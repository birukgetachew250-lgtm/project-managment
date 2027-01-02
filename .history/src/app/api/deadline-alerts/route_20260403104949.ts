import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { sendEmail, deadlineEmailTemplate } from '@/lib/email';
import { differenceInDays, format, endOfDay, isAfter } from 'date-fns';
import { logAudit } from '@/lib/audit';

// This endpoint should be called by a cron job (e.g. daily at 8 AM)
// Protect with a secret key in production
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('Authorization');
  const cronSecret = process.env.CRON_SECRET;
  
  // In production, require a secret token
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const alertDaysSetting = await prisma.setting.findUnique({ where: { key: 'deadlineAlertDays' } });
    const alertDays = parseInt(alertDaysSetting?.value ?? '7');

    const orgSetting = await prisma.setting.findUnique({ where: { key: 'organizationName' } });
    const orgName = orgSetting?.value ?? 'Zemen Bank EPMO';

    const baseUrl = process.env.NEXTAUTH_URL ?? 'http://localhost:9002';
    const today = new Date();
    const alertThreshold = new Date(today);
    alertThreshold.setDate(alertThreshold.getDate() + alertDays);

    // Find tasks that are:
    // 1. Not DONE
    // 2. Assigned to users
    // 3. End date is within alert window (or already past)
    const dueTasks = await prisma.task.findMany({
      where: {
        status: { not: 'DONE' },
        endDate: { lte: alertThreshold },
        assignees: { some: {} },
      },
      include: {
        assignees: { select: { id: true, name: true, email: true } },
        milestone: {
          include: {
            project: { select: { id: true, name: true } },
          },
        },
      },
    });

    const results: { taskId: string; usersNotified: number; notifications: number }[] = [];

    for (const task of dueTasks) {
      const daysLeft = differenceInDays(endOfDay(task.endDate), today);
      const isOverdue = isAfter(today, endOfDay(task.endDate));
      
      // Skip tasks that are way overdue (more than 30 days) to avoid spam
      if (daysLeft < -30) continue;

      let notificationCount = 0;
      let emailCount = 0;

      for (const user of task.assignees) {
        // Create in-app notification (skip if one was sent in the last 24h for this task)
        const recentNotification = await prisma.notification.findFirst({
          where: {
            recipientId: user.id,
            link: `/tasks/${task.id}`,
            type: 'DEADLINE',
            createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
          },
        });

        if (!recentNotification) {
          const message = isOverdue
            ? `Task "${task.title}" in project "${task.milestone.project.name}" is OVERDUE by ${Math.abs(daysLeft)} day(s).`
            : daysLeft === 0
            ? `Task "${task.title}" in project "${task.milestone.project.name}" is due TODAY.`
            : `Task "${task.title}" in project "${task.milestone.project.name}" is due in ${daysLeft} day(s).`;

          // Find admin to use as sender
          const adminUser = await prisma.user.findFirst({ where: { roles: { some: { name: 'Admin' } } } });
          if (adminUser) {
            await prisma.notification.create({
              data: {
                message,
                link: `/tasks/${task.id}`,
                type: 'DEADLINE',
                recipientId: user.id,
                senderId: adminUser.id,
                read: false,
              },
            });
            notificationCount++;
          }

          // Send email if configured
          if (user.email) {
            try {
              await sendEmail({
                to: user.email,
                subject: isOverdue
                  ? `⚠ OVERDUE: ${task.title}`
                  : `📅 Deadline Reminder: ${task.title} (${daysLeft === 0 ? 'Today' : `${daysLeft} day${daysLeft > 1 ? 's' : ''}`})`,
                html: deadlineEmailTemplate({
                  userName: user.name ?? 'Team Member',
                  taskTitle: task.title,
                  projectName: task.milestone.project.name,
                  dueDate: format(task.endDate, 'MMMM dd, yyyy'),
                  daysLeft,
                  taskUrl: `${baseUrl}/tasks/${task.id}`,
                  orgName,
                }),
              });
              emailCount++;
            } catch (emailErr) {
              console.error(`[DeadlineAlert] Email failed for ${user.email}:`, emailErr);
            }
          }
        }
      }

      if (notificationCount > 0 || emailCount > 0) {
        results.push({ taskId: task.id, usersNotified: task.assignees.length, notifications: notificationCount });
      }
    }

    // Log the cron run
    const systemUser = await prisma.user.findFirst({ where: { roles: { some: { name: 'Admin' } } } });
    if (systemUser) {
      await logAudit({
        action: 'UPDATE_SETTINGS',
        entity: 'System',
        details: { cron: 'deadline-alerts', tasksProcessed: dueTasks.length, results },
        userId: systemUser.id,
      });
    }

    return NextResponse.json({
      success: true,
      tasksScanned: dueTasks.length,
      alertsSent: results.length,
      results,
    });
  } catch (error) {
    console.error('[DeadlineAlert] Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
