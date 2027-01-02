
import { PrismaClient, Prisma } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log(`Clearing existing data...`);
  await prisma.auditLog.deleteMany();
  await prisma.taskAttachment.deleteMany();
  await prisma.roleDelegation.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.taskUpdate.deleteMany();
  await prisma.task.deleteMany();
  await prisma.milestone.deleteMany();
  await prisma.team.deleteMany();
  await prisma.blocker.deleteMany();
  await prisma.timelineChangeRequest.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.project.deleteMany();
  await prisma.user.deleteMany();
  await prisma.role.deleteMany();
  await prisma.department.deleteMany();
  await prisma.pmoDivision.deleteMany();
  await prisma.projectStatus.deleteMany();
  await prisma.setting.deleteMany();
  console.log('Existing data cleared.');

  console.log(`Start seeding ...`);

  // --- Project Statuses ---
  const statuses = [
    { id: 'status-active',     name: 'Active' },
    { id: 'status-pending',    name: 'Pending' },
    { id: 'status-parked',     name: 'Parked' },
    { id: 'status-completed',  name: 'Completed' },
    { id: 'status-handover',   name: 'On Handover' },
  ];
  for (const s of statuses) await prisma.projectStatus.create({ data: s });
  console.log(`Seeded ${statuses.length} project statuses.`);

  // --- PMO Divisions ---
  const pmoDivisions = [
    { id: 'pmo-tech', name: 'Technical Programs', responsibleName: 'Biruk Zegeju', responsibleTitle: 'Director', responsiblePhone: '0913212762' },
    { id: 'pmo-biz',  name: 'Business Programs',  responsibleName: 'Nigatu Wolde',  responsibleTitle: 'Director Business Programs', responsiblePhone: '0911467473' },
  ];
  for (const pmo of pmoDivisions) await prisma.pmoDivision.create({ data: pmo });
  console.log(`Seeded ${pmoDivisions.length} PMO divisions.`);

  // --- Departments ---
  const departments = [
    { id: 'dept-digital', name: 'Digital Banking Office' },
    { id: 'dept-infra',   name: 'IS-Infrastructure' },
    { id: 'dept-finance', name: 'Finance' },
    { id: 'dept-hr',      name: 'Human Capital' },
    { id: 'dept-risk',    name: 'Risk & Compliance' },
    { id: 'dept-ops',     name: 'Operations' },
  ];
  for (const d of departments) await prisma.department.create({ data: d });
  console.log(`Seeded ${departments.length} departments.`);

  // --- Roles ---
  const roles = [
    {
      id: 'role-admin', name: 'Admin', description: 'Full access to all system features.',
      permissions: [
        'dashboard:view','my-tasks:view','team-view:view','team-view:manage','team-view:manage-all',
        'projects:create','projects:read','projects:update','projects:delete',
        'milestones:view','gantt:view','pmo-divisions:view','pmo-divisions:create','pmo-divisions:update','pmo-divisions:delete',
        'departments:read','departments:create','departments:update','departments:delete',
        'teams:create','teams:read','teams:update','teams:delete',
        'payments:view','payment-approvals:view','payment-approvals:manage',
        'reports:view','reports:export','settings:manage','config:manage-users','config:manage-roles',
        'tasks:approve','timeline:approve','timeline:request',
        'audit:view','delegation:manage','delegation:approve',
      ],
    },
    {
      id: 'role-pm', name: 'Project Manager', description: 'Can create and manage assigned projects, teams, and tasks.',
      permissions: [
        'dashboard:view','my-tasks:view','team-view:view','team-view:manage',
        'projects:create','projects:read','projects:update',
        'milestones:view','gantt:view','reports:view','reports:export',
        'timeline:request','tasks:approve','delegation:manage',
      ],
    },
    {
      id: 'role-member', name: 'Member', description: 'Can view assigned tasks and update their status.',
      permissions: ['dashboard:view','my-tasks:view','projects:read','milestones:view','gantt:view'],
    },
    {
      id: 'role-lead', name: 'Team Lead', description: 'Can manage tasks for their team.',
      permissions: ['dashboard:view','my-tasks:view','team-view:view','team-view:manage','projects:read','milestones:view','gantt:view','tasks:approve'],
    },
    {
      id: 'role-ceo', name: 'CEO', description: 'High-level read-only access to portfolio reports.',
      permissions: ['dashboard:view','reports:view','reports:export','projects:read','gantt:view'],
    },
  ];
  for (const r of roles) await prisma.role.create({ data: r });
  console.log(`Seeded ${roles.length} roles.`);

  // --- Users ---
  const hashedPw = await bcrypt.hash('Password@123', 10);
  const adminPw  = await bcrypt.hash('Admin@2024!',  10);

  const users = [
    { id: 'user-admin',   firstName: 'Admin',   lastName: 'User',     email: 'admin@zemenbankepmo.com',   phone: '0900000000', pmoId: 'pmo-tech', roleIds: ['role-admin'],  pw: adminPw },
    { id: 'user-pm1',     firstName: 'Alice',   lastName: 'Johnson',  email: 'alice@zemenbankepmo.com',   phone: '0911111111', pmoId: 'pmo-tech', roleIds: ['role-pm'],     pw: hashedPw },
    { id: 'user-pm2',     firstName: 'Solomon', lastName: 'Tadesse',  email: 'solomon@zemenbankepmo.com', phone: '0922001100', pmoId: 'pmo-biz',  roleIds: ['role-pm'],     pw: hashedPw },
    { id: 'user-lead1',   firstName: 'Charlie', lastName: 'Brown',    email: 'charlie@zemenbankepmo.com', phone: '0933333333', pmoId: 'pmo-tech', roleIds: ['role-lead'],   pw: hashedPw },
    { id: 'user-lead2',   firstName: 'Hana',    lastName: 'Bekele',   email: 'hana@zemenbankepmo.com',    phone: '0944001100', pmoId: 'pmo-biz',  roleIds: ['role-lead'],   pw: hashedPw },
    { id: 'user-member1', firstName: 'Bob',     lastName: 'Williams', email: 'bob@zemenbankepmo.com',     phone: '0922222222', pmoId: 'pmo-tech', roleIds: ['role-member'], pw: hashedPw },
    { id: 'user-member2', firstName: 'Sara',    lastName: 'Alemu',    email: 'sara@zemenbankepmo.com',    phone: '0955002200', pmoId: 'pmo-tech', roleIds: ['role-member'], pw: hashedPw },
    { id: 'user-member3', firstName: 'Daniel',  lastName: 'Girma',    email: 'daniel@zemenbankepmo.com',  phone: '0966003300', pmoId: 'pmo-biz',  roleIds: ['role-member'], pw: hashedPw },
    { id: 'user-member4', firstName: 'Mekdes',  lastName: 'Haile',    email: 'mekdes@zemenbankepmo.com',  phone: '0977004400', pmoId: 'pmo-biz',  roleIds: ['role-member'], pw: hashedPw },
    { id: 'user-ceo',     firstName: 'Diana',   lastName: 'Miller',   email: 'diana@zemenbankepmo.com',   phone: '0944444444', pmoId: null,        roleIds: ['role-ceo'],    pw: hashedPw },
  ];

  for (const u of users) {
    await prisma.user.create({
      data: {
        id: u.id,
        name: `${u.firstName} ${u.lastName}`,
        firstName: u.firstName,
        lastName: u.lastName,
        email: u.email,
        phoneNumber: u.phone,
        avatar: `https://i.pravatar.cc/150?u=${u.id}`,
        password: u.pw,
        pmoDivisionId: u.pmoId,
        roles: { connect: u.roleIds.map(id => ({ id })) },
      },
    });
  }
  console.log(`Seeded ${users.length} users.`);

  // --- Projects ---
  const today = new Date();
  const addDays = (d: Date, n: number) => { const r = new Date(d); r.setDate(r.getDate() + n); return r; };

  const projects = [
    { id: 'proj-1', name: 'Automate EPMO', description: 'Design and develop a software solution to automate key EPMO tasks.', startDate: new Date('2025-01-01'), endDate: addDays(today, 60),  workingYear: '2024/2025', statusId: 'status-active',    pmoDivisionId: 'pmo-tech', projectManagerId: 'user-pm1',  totalCost: new Prisma.Decimal(120000), currency: 'ETB', deptIds: ['dept-digital','dept-infra'] },
    { id: 'proj-2', name: 'Capital Market Entry', description: 'Listing of Zemen Bank on the ESX Capital Market.',              startDate: new Date('2025-02-01'), endDate: addDays(today, 10),  workingYear: '2024/2025', statusId: 'status-active',    pmoDivisionId: 'pmo-biz',  projectManagerId: 'user-pm2',  totalCost: new Prisma.Decimal(500000), currency: 'ETB', deptIds: ['dept-finance'] },
    { id: 'proj-3', name: 'Core Banking Upgrade', description: 'Upgrade of the core banking system to the latest version.',     startDate: new Date('2024-10-01'), endDate: addDays(today, -5), workingYear: '2024/2025', statusId: 'status-active',    pmoDivisionId: 'pmo-tech', projectManagerId: 'user-pm1',  totalCost: new Prisma.Decimal(800000), currency: 'ETB', deptIds: ['dept-infra','dept-ops'] },
    { id: 'proj-4', name: 'HR Digital Transformation', description: 'Digitize HR processes including recruitment and payroll.', startDate: new Date('2024-07-01'), endDate: new Date('2025-06-30'), workingYear: '2024/2025', statusId: 'status-pending', pmoDivisionId: 'pmo-biz',  projectManagerId: 'user-pm2',  totalCost: new Prisma.Decimal(200000), currency: 'ETB', deptIds: ['dept-hr'] },
    { id: 'proj-5', name: 'Mobile Banking 2.0', description: 'Complete revamp of the mobile banking app with modern UI.',       startDate: new Date('2024-06-01'), endDate: new Date('2024-12-31'), workingYear: '2024/2025', statusId: 'status-completed', pmoDivisionId: 'pmo-tech', projectManagerId: 'user-pm1', totalCost: new Prisma.Decimal(350000), currency: 'ETB', deptIds: ['dept-digital'] },
  ];

  for (const p of projects) {
    const { deptIds, ...pData } = p;
    await prisma.project.create({ data: { ...pData, responsibleDepartments: { connect: deptIds.map(id => ({ id })) } } });
  }
  console.log(`Seeded ${projects.length} projects.`);

  // --- Milestones ---
  const milestones = [
    { id: 'mile-1-1', title: 'Phase 1: Planning & Design', description: 'Finalize requirements and UI/UX design.', startDate: new Date('2025-01-01'), dueDate: new Date('2025-02-28'), weight: 20, projectId: 'proj-1' },
    { id: 'mile-1-2', title: 'Phase 2: Development',       description: 'Full-stack development of all features.',  startDate: new Date('2025-03-01'), dueDate: addDays(today, 30),  weight: 60, projectId: 'proj-1' },
    { id: 'mile-1-3', title: 'Phase 3: Testing & Deploy',  description: 'QA, UAT, and production deployment.',      startDate: addDays(today, 31),  dueDate: addDays(today, 60), weight: 20, projectId: 'proj-1' },
    { id: 'mile-2-1', title: 'Legal & Regulatory Prep',    description: 'Preparation of all required legal docs.',  startDate: new Date('2025-02-01'), dueDate: new Date('2025-03-31'), weight: 30, projectId: 'proj-2' },
    { id: 'mile-2-2', title: 'ESX Listing Submission',     description: 'Submit all documents to ESX for listing.', startDate: new Date('2025-04-01'), dueDate: addDays(today, 10),  weight: 70, projectId: 'proj-2' },
    { id: 'mile-3-1', title: 'Vendor Assessment',          description: 'Evaluate and select upgrade vendor.',      startDate: new Date('2024-10-01'), dueDate: new Date('2024-11-30'), weight: 15, projectId: 'proj-3' },
    { id: 'mile-3-2', title: 'Migration & Rollout',        description: 'Data migration and system rollout.',       startDate: new Date('2024-12-01'), dueDate: addDays(today, -5),  weight: 85, projectId: 'proj-3' },
    { id: 'mile-4-1', title: 'Requirement Gathering',      description: 'HR process documentation and gap analysis.',startDate: new Date('2024-07-01'), dueDate: new Date('2024-09-30'), weight: 20, projectId: 'proj-4' },
    { id: 'mile-4-2', title: 'System Selection & Pilot',   description: 'Vendor selection and pilot testing.',      startDate: new Date('2024-10-01'), dueDate: new Date('2025-03-31'), weight: 80, projectId: 'proj-4' },
    { id: 'mile-5-1', title: 'UI/UX Redesign',             description: 'Complete redesign of mobile app UI.',      startDate: new Date('2024-06-01'), dueDate: new Date('2024-08-31'), weight: 30, projectId: 'proj-5' },
    { id: 'mile-5-2', title: 'Development & Launch',       description: 'App development and store release.',       startDate: new Date('2024-09-01'), dueDate: new Date('2024-12-31'), weight: 70, projectId: 'proj-5' },
  ];
  for (const m of milestones) await prisma.milestone.create({ data: m });
  console.log(`Seeded ${milestones.length} milestones.`);

  // --- Tasks ---
  const tasksData = [
    { id: 'task-1-1', title: 'Backend API Development',        desc: 'Develop REST APIs for EPMO module.',           status: 'IN_PROGRESS',    priority: 'HIGH',     start: new Date('2025-03-01'), end: addDays(today, 15),  w: 35, prog: 65,  milestoneId: 'mile-1-2', assigneeIds: ['user-member1'] },
    { id: 'task-1-2', title: 'Frontend UI Implementation',     desc: 'Implement all UI pages and components.',       status: 'IN_PROGRESS',    priority: 'HIGH',     start: new Date('2025-03-10'), end: addDays(today, 20),  w: 35, prog: 40,  milestoneId: 'mile-1-2', assigneeIds: ['user-member2'] },
    { id: 'task-1-3', title: 'Database Schema Design',         desc: 'Design and document the full DB schema.',      status: 'DONE',           priority: 'CRITICAL', start: new Date('2025-01-15'), end: new Date('2025-02-15'), w: 15, prog: 100, milestoneId: 'mile-1-1', assigneeIds: ['user-lead1'], completedAt: new Date('2025-02-10') },
    { id: 'task-1-4', title: 'Authentication & Authorisation', desc: 'Implement RBAC and session management.',       status: 'PENDING_REVIEW', priority: 'HIGH',     start: new Date('2025-02-20'), end: addDays(today, 5),   w: 15, prog: 90,  milestoneId: 'mile-1-2', assigneeIds: ['user-member1','user-lead1'], approvalStatus: 'PENDING_APPROVAL' },
    { id: 'task-2-1', title: 'Prepare Prospectus Document',    desc: 'Draft the IPO prospectus for ESX.',            status: 'IN_PROGRESS',    priority: 'CRITICAL', start: new Date('2025-02-01'), end: addDays(today, 3),   w: 40, prog: 80,  milestoneId: 'mile-2-2', assigneeIds: ['user-member3'] },
    { id: 'task-2-2', title: 'Legal Compliance Review',        desc: 'Internal legal review of all submissions.',    status: 'TODO',           priority: 'CRITICAL', start: addDays(today, -2), end: addDays(today, 8),    w: 30, prog: 0,   milestoneId: 'mile-2-2', assigneeIds: ['user-lead2'] },
    { id: 'task-2-3', title: 'Financial Audit Preparation',    desc: 'Prepare financial statements for audit.',      status: 'DONE',           priority: 'HIGH',     start: new Date('2025-02-01'), end: new Date('2025-03-31'), w: 30, prog: 100, milestoneId: 'mile-2-1', assigneeIds: ['user-member4'], completedAt: new Date('2025-03-28') },
    { id: 'task-3-1', title: 'Vendor Shortlisting',            desc: 'RFP and vendor evaluation matrix.',            status: 'DONE',           priority: 'HIGH',     start: new Date('2024-10-01'), end: new Date('2024-11-15'), w: 15, prog: 100, milestoneId: 'mile-3-1', assigneeIds: ['user-lead1'], completedAt: new Date('2024-11-10') },
    { id: 'task-3-2', title: 'Data Migration',                 desc: 'Migrate all historical banking data.',         status: 'IN_PROGRESS',    priority: 'CRITICAL', start: new Date('2024-12-01'), end: addDays(today, -5),   w: 50, prog: 70,  milestoneId: 'mile-3-2', assigneeIds: ['user-member1','user-member2'] },
    { id: 'task-3-3', title: 'System Integration Testing',     desc: 'End-to-end testing of upgraded system.',       status: 'TODO',           priority: 'CRITICAL', start: addDays(today, -3), end: addDays(today, 7),    w: 35, prog: 0,   milestoneId: 'mile-3-2', assigneeIds: ['user-lead1','user-member1'] },
    { id: 'task-5-1', title: 'Design Wireframes',              desc: 'Create wireframes for all screens.',           status: 'DONE',           priority: 'HIGH',     start: new Date('2024-06-01'), end: new Date('2024-07-31'), w: 30, prog: 100, milestoneId: 'mile-5-1', assigneeIds: ['user-member2'], completedAt: new Date('2024-07-28') },
    { id: 'task-5-2', title: 'Mobile App Development',         desc: 'iOS and Android development.',                 status: 'DONE',           priority: 'HIGH',     start: new Date('2024-09-01'), end: new Date('2024-11-30'), w: 50, prog: 100, milestoneId: 'mile-5-2', assigneeIds: ['user-member1','user-member2'], completedAt: new Date('2024-11-25') },
    { id: 'task-5-3', title: 'App Store Submission',           desc: 'Submit app to Apple App Store and Play Store.',status: 'DONE',           priority: 'MEDIUM',   start: new Date('2024-12-01'), end: new Date('2024-12-31'), w: 20, prog: 100, milestoneId: 'mile-5-2', assigneeIds: ['user-lead1'], completedAt: new Date('2024-12-20') },
  ];

  for (const t of tasksData) {
    const { assigneeIds, desc, start, end, w, prog, approvalStatus, completedAt, ...rest } = t;
    await prisma.task.create({
      data: {
        ...rest, description: desc, startDate: start, endDate: end, weight: w, progress: prog,
        completedAt: completedAt ?? null, approvalStatus: approvalStatus ?? null,
        assignees: { connect: assigneeIds.map(id => ({ id })) },
      },
    });
  }
  console.log(`Seeded ${tasksData.length} tasks.`);

  // --- Task Updates ---
  const taskUpdates = [
    { id: 'upd-1', text: 'Started backend API work. Auth endpoints complete.',       type: 'COMMENT',       progressPercentage: 65, authorId: 'user-member1', taskId: 'task-1-1' },
    { id: 'upd-2', text: 'Dashboard and project list pages completed.',              type: 'STATUS_CHANGE', progressPercentage: 40, authorId: 'user-member2', taskId: 'task-1-2' },
    { id: 'upd-3', text: 'Submitted for review. Authentication flow fully tested.',  type: 'COMMENT',       progressPercentage: 90, authorId: 'user-member1', taskId: 'task-1-4' },
    { id: 'upd-4', text: 'Prospectus first draft ready for review.',                 type: 'COMMENT',       progressPercentage: 80, authorId: 'user-member3', taskId: 'task-2-1' },
    { id: 'upd-5', text: 'Data migration 70% complete. Running validation checks.',  type: 'STATUS_CHANGE', progressPercentage: 70, authorId: 'user-member1', taskId: 'task-3-2' },
  ];
  for (const u of taskUpdates) await prisma.taskUpdate.create({ data: u });
  console.log(`Seeded ${taskUpdates.length} task updates.`);

  // --- Teams ---
  const teams = [
    { id: 'team-1', name: 'EPMO Dev Team',      projectId: 'proj-1', teamLeadId: 'user-lead1', memberIds: ['user-member1','user-member2'] },
    { id: 'team-2', name: 'Capital Market Team', projectId: 'proj-2', teamLeadId: 'user-lead2', memberIds: ['user-member3','user-member4'] },
    { id: 'team-3', name: 'Core Banking Team',   projectId: 'proj-3', teamLeadId: 'user-lead1', memberIds: ['user-member1','user-member2'] },
    { id: 'team-4', name: 'Mobile Dev Team',     projectId: 'proj-5', teamLeadId: 'user-lead1', memberIds: ['user-member1','user-member2'] },
  ];
  for (const tm of teams) {
    const { memberIds, ...tmData } = tm;
    await prisma.team.create({ data: { ...tmData, members: { connect: memberIds.map(id => ({ id })) } } });
  }
  console.log(`Seeded ${teams.length} teams.`);

  // --- Payments ---
  const payments = [
    { id: 'pay-1', title: 'Phase 1 Milestone Payment',  description: 'Planning & design completion.',       amount: new Prisma.Decimal(36000),  paymentDate: new Date('2025-03-01'), status: 'APPROVED', projectId: 'proj-1' },
    { id: 'pay-2', title: 'Development Advance',         description: 'Advance payment for development.',    amount: new Prisma.Decimal(48000),  paymentDate: addDays(today, 5),      status: 'PENDING',  projectId: 'proj-1' },
    { id: 'pay-3', title: 'Legal Advisory Fee',          description: 'Legal consultants for ESX listing.',  amount: new Prisma.Decimal(75000),  paymentDate: new Date('2025-03-15'), status: 'APPROVED', projectId: 'proj-2' },
    { id: 'pay-4', title: 'Vendor License Fee',          description: 'Core banking vendor annual license.', amount: new Prisma.Decimal(200000), paymentDate: addDays(today, -2),     status: 'PENDING',  projectId: 'proj-3' },
  ];
  for (const p of payments) await prisma.payment.create({ data: p });
  console.log(`Seeded ${payments.length} payments.`);

  // --- Blockers ---
  const blockers = [
    { id: 'blk-1', description: 'Integration with existing HR system API blocked due to missing documentation.',   status: 'OPEN',     projectId: 'proj-1' },
    { id: 'blk-2', description: 'ESX portal is down and document submission is unavailable.',                      status: 'OPEN',     projectId: 'proj-2' },
    { id: 'blk-3', description: 'Vendor delayed delivery of migration scripts by 2 weeks.',                        status: 'OPEN',     projectId: 'proj-3' },
    { id: 'blk-4', description: 'Apple App Store review was initially rejected due to privacy policy issue.',      status: 'RESOLVED', resolution: 'Updated privacy policy and resubmitted. Approved on Dec 20.', resolvedAt: new Date('2024-12-20'), projectId: 'proj-5' },
  ];
  for (const b of blockers) await prisma.blocker.create({ data: b });
  console.log(`Seeded ${blockers.length} blockers.`);

  // --- Role Delegations ---
  const delegations = [
    { id: 'delg-1', delegatedRole: 'Project Manager', reason: 'Alice is on leave. Solomon will cover project-1 for 2 weeks.', status: 'APPROVED', startDate: addDays(today, 1), endDate: addDays(today, 14), delegatorId: 'user-pm1',   delegateeId: 'user-pm2',     reviewedById: 'user-admin', reviewNotes: 'Approved. Solomon is qualified.', projectId: 'proj-1' },
    { id: 'delg-2', delegatedRole: 'Team Lead',        reason: 'Charlie will be in training. Bob to handle team coordination.', status: 'PENDING', startDate: addDays(today, 3), endDate: addDays(today, 10), delegatorId: 'user-lead1', delegateeId: 'user-member1', projectId: 'proj-1' },
  ];
  for (const d of delegations) await prisma.roleDelegation.create({ data: d });
  console.log(`Seeded ${delegations.length} role delegations.`);

  // --- Audit Logs ---
  const auditLogs = [
    { action: 'USER_LOGIN',      entity: 'User',    entityId: 'user-admin',   details: { method: 'credentials' },             userId: 'user-admin',   ipAddress: '192.168.1.1' },
    { action: 'CREATE_PROJECT',  entity: 'Project', entityId: 'proj-1',       details: { name: 'Automate EPMO' },              userId: 'user-pm1',     ipAddress: '192.168.1.2' },
    { action: 'ASSIGN_TASK',     entity: 'Task',    entityId: 'task-1-1',     details: { assignee: 'bob@zemenbankepmo.com' },  userId: 'user-lead1',   ipAddress: '192.168.1.3' },
    { action: 'APPROVE_PAYMENT', entity: 'Payment', entityId: 'pay-1',        details: { amount: 36000, currency: 'ETB' },     userId: 'user-admin',   ipAddress: '192.168.1.1' },
    { action: 'UPDATE_TASK',     entity: 'Task',    entityId: 'task-1-2',     details: { progress: 40 },                       userId: 'user-member2', ipAddress: '192.168.1.4' },
  ];
  for (const a of auditLogs) await prisma.auditLog.create({ data: a });
  console.log(`Seeded ${auditLogs.length} audit logs.`);

  // --- Notifications ---
  const notifications = [
    { message: 'Task "Backend API Development" is due in 15 days.',                    link: '/tasks/task-1-1',         type: 'DEADLINE',   recipientId: 'user-member1', senderId: 'user-admin', read: false },
    { message: 'Your task "Authentication & Authorisation" is pending approval.',       link: '/tasks/task-1-4',         type: 'APPROVAL',   recipientId: 'user-lead1',   senderId: 'user-member1', read: false },
    { message: 'Role delegation from Alice Johnson is pending your approval.',          link: '/delegation-approvals',   type: 'DELEGATION', recipientId: 'user-admin',   senderId: 'user-pm1', read: false },
    { message: 'Project "Core Banking Upgrade" deadline has passed.',                   link: '/projects/proj-3',        type: 'WARNING',    recipientId: 'user-pm1',     senderId: 'user-admin', read: false },
    { message: 'Payment of ETB 48,000 for EPMO project is awaiting approval.',         link: '/payment-approvals',      type: 'APPROVAL',   recipientId: 'user-admin',   senderId: 'user-pm1', read: false },
  ];
  for (const n of notifications) await prisma.notification.create({ data: n });
  console.log(`Seeded ${notifications.length} notifications.`);

  // --- Timeline Change Requests ---
  await prisma.timelineChangeRequest.create({
    data: { projectId: 'proj-3', oldEndDate: addDays(today, -5), newEndDate: addDays(today, 30), reason: 'Vendor delayed migration scripts. Need 30 more days to complete safely.', status: 'PENDING', requestedById: 'user-pm1' },
  });
  console.log('Seeded 1 timeline change request.');

  // --- Settings ---
  await prisma.setting.createMany({
    data: [
      { key: 'activeWorkingYear',  value: '2024/2025' },
      { key: 'deadlineAlertDays',  value: '7' },
      { key: 'emailAlertsEnabled', value: 'true' },
      { key: 'smtpHost',           value: 'smtp.gmail.com' },
      { key: 'smtpPort',           value: '587' },
      { key: 'smtpUser',           value: '' },
      { key: 'smtpPass',           value: '' },
      { key: 'organizationName',   value: 'Zemen Bank EPMO' },
    ],
  });
  console.log('Seeded settings.');

  console.log(`\n✅ Seeding completed!`);
  console.log(`\nDefault Login Credentials:`);
  console.log(`  Admin:    admin@zemenbankepmo.com  /  Admin@2024!`);
  console.log(`  PM:       alice@zemenbankepmo.com  /  Password@123`);
  console.log(`  Lead:     charlie@zemenbankepmo.com /  Password@123`);
  console.log(`  Member:   bob@zemenbankepmo.com    /  Password@123`);
  console.log(`  CEO:      diana@zemenbankepmo.com  /  Password@123`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

  const statuses = [
    { id: 'clwxs0y7c000208l3fc8f5x2g', name: 'Active' },
    { id: 'clwxs0y7d000308l3b1n0a9k6', name: 'Pending' },
    { id: 'clwxs0y7d000408l3h8d3g7k5', name: 'Parked' },
    { id: 'clwxs0y7d000508l3e2f4a9b8', name: 'Completed' },
    { id: 'clwxs0y7d000608l3c3h6g7k9', name: 'On Handover' },
  ];
  for (const status of statuses) {
    await prisma.projectStatus.create({ data: status });
  }
  console.log(`Seeded ${statuses.length} project statuses.`);

  // Seed PmoDivision
  const pmoDivisions = [
    { id: 'clwxs0y7e000708l3a4b5c6d7', name: 'Technical Programs', responsibleName: 'Biruk Zegeju', responsibleTitle: 'Director', responsiblePhone: '0913212762' },
    { id: 'clwxs0y7e000808l3d8e9f0g1', name: 'Business Programs', responsibleName: 'Nigatu Wolde', responsibleTitle: 'Director Business Programs', responsiblePhone: '0911467473' },
  ];
  for (const pmo of pmoDivisions) {
    await prisma.pmoDivision.create({ data: pmo });
  }
  console.log(`Seeded ${pmoDivisions.length} PMO divisions.`);
  
  // Seed Department
  const departments = [
    { id: 'clwxs0y7f000908l3b1c2d3e4', name: 'Digital Banking Office' },
    { id: 'clwxs0y7f000a08l3f5g6h7i8', name: 'IS-Infrastructure' },
    { id: 'clwxs0y7g000b08l3j9k0l1m2', name: 'Finance' },
    { id: 'clwxs0y7g000c08l3n3o4p5q6', name: 'Human Capital' },
  ];
  for (const dept of departments) {
    await prisma.department.create({ data: dept });
  }
  console.log(`Seeded ${departments.length} departments.`);
  
  // Seed Roles
  const roles = [
    { id: 'clwxs0y7h000d08l3a1b2c3d4', name: 'Admin', description: 'Full access to all system features.', permissions: ['dashboard:view','my-tasks:view','team-view:view','team-view:manage','projects:create','projects:read','projects:update','projects:delete','milestones:view','gantt:view','pmo-divisions:view','pmo-divisions:create','pmo-divisions:update','pmo-divisions:delete','departments:read','departments:create','departments:update','departments:delete','teams:create','teams:read','teams:update','teams:delete','payments:view','payment-approvals:view','payment-approvals:manage','reports:view','settings:manage','config:manage-users','config:manage-roles'] },
    { id: 'clwxs0y7h000e08l3e5f6g7h8', name: 'Project Manager', description: 'Can create and manage assigned projects, teams, and tasks.', permissions: ['dashboard:view','my-tasks:view','team-view:view','team-view:manage','projects:create','projects:read','projects:update','milestones:view','gantt:view','reports:view', 'timeline:request'] },
    { id: 'clwxs0y7i000f08l3i9j0k1l2', name: 'Member', description: 'Can view assigned tasks and update their status.', permissions: ['dashboard:view','my-tasks:view','projects:read','milestones:view','gantt:view'] },
    { id: 'clwxs0y7i000g08l3m3n4o5p6', name: 'Team Lead', description: 'Can manage tasks for their team.', permissions: ['dashboard:view','my-tasks:view','team-view:view','team-view:manage','projects:read','milestones:view','gantt:view'] },
    { id: 'clwxs0y7j000h08l3q7r8s9t0', name: 'CEO', description: 'Has high-level read-only access to portfolio reports.', permissions: ['dashboard:view','reports:view','projects:read','gantt:view'] },
  ];
  for (const role of roles) {
    await prisma.role.create({ data: role });
  }
  console.log(`Seeded ${roles.length} roles.`);

  // Seed Users
  const users = [
    { id: 'b1e55c84-9055-4eb5-8bd4-a262538f7e66', name: 'Admin User', firstName: 'Admin', lastName: 'User', email: 'admin@zemenbankepmo.com', phoneNumber: '0900000000', pmoDivisionId: pmoDivisions[0].id, roleIds: [roles[0].id] },
    { id: 'user-pm-1', name: 'Alice Johnson', firstName: 'Alice', lastName: 'Johnson', email: 'alice@zemenbankepmo.com', phoneNumber: '0911111111', pmoDivisionId: pmoDivisions[0].id, roleIds: [roles[1].id] },
    { id: 'user-member-1', name: 'Bob Williams', firstName: 'Bob', lastName: 'Williams', email: 'bob@zemenbankepmo.com', phoneNumber: '0922222222', pmoDivisionId: pmoDivisions[0].id, roleIds: [roles[2].id] },
    { id: 'user-lead-1', name: 'Charlie Brown', firstName: 'Charlie', lastName: 'Brown', email: 'charlie@zemenbankepmo.com', phoneNumber: '0933333333', pmoDivisionId: pmoDivisions[0].id, roleIds: [roles[3].id] },
    { id: 'user-ceo-1', name: 'Diana Miller', firstName: 'Diana', lastName: 'Miller', email: 'diana@zemenbankepmo.com', phoneNumber: '0944444444', roleIds: [roles[4].id] },
  ];

  for (const userData of users) {
    await prisma.user.create({
      data: {
        id: userData.id,
        name: userData.name,
        firstName: userData.firstName,
        lastName: userData.lastName,
        email: userData.email,
        phoneNumber: userData.phoneNumber,
        avatar: `https://i.pravatar.cc/150?u=${userData.id}`,
        pmoDivisionId: userData.pmoDivisionId,
        roles: {
          connect: userData.roleIds.map(id => ({ id }))
        }
      }
    });
  }
  console.log(`Seeded ${users.length} users.`);

  // Seed Projects
  const projects = [
    {
      id: 'proj-1',
      name: 'Automate EPMO',
      description: 'Design and develop a software solution to automate key tasks within the Enterprise Program Management Office.',
      startDate: new Date('2024-07-01'),
      endDate: new Date('2024-12-31'),
      workingYear: '2024/2025',
      statusId: statuses[0].id, // Active
      pmoDivisionId: pmoDivisions[0].id,
      projectManagerId: users[1].id, // Alice Johnson
      totalCost: new Prisma.Decimal(120000.00),
      currency: 'ETB',
      responsibleDepartmentIds: [departments[0].id, departments[1].id],
    },
    {
      id: 'proj-2',
      name: 'Capital Market Entry',
      description: 'Listing of Zemen Bank in the Capital Market (ESX) to enable it to sell shares and raise capital.',
      startDate: new Date('2024-08-15'),
      endDate: new Date('2025-03-15'),
      workingYear: '2024/2025',
      statusId: statuses[1].id, // Pending
      pmoDivisionId: pmoDivisions[1].id,
      projectManagerId: users[1].id,
      totalCost: null,
      currency: 'ETB',
      responsibleDepartmentIds: [departments[2].id],
    },
  ];

  for (const proj of projects) {
    const { responsibleDepartmentIds, ...projectData } = proj;
    await prisma.project.create({
      data: {
        ...projectData,
        responsibleDepartments: {
          connect: responsibleDepartmentIds.map(id => ({ id })),
        }
      }
    });
  }
  console.log(`Seeded ${projects.length} projects.`);

  // Seed Milestones
  const milestones = [
    {
      id: 'mile-1-1',
      title: 'Phase 1: Planning & Design',
      description: 'Finalize requirements, system architecture, and UI/UX design.',
      startDate: new Date('2024-07-01'),
      dueDate: new Date('2024-08-31'),
      weight: 30,
      projectId: projects[0].id,
    },
    {
      id: 'mile-1-2',
      title: 'Phase 2: Development & Testing',
      description: 'Complete frontend and backend development and conduct internal QA.',
      startDate: new Date('2024-09-01'),
      dueDate: new Date('2024-11-30'),
      weight: 60,
      projectId: projects[0].id,
    },
    {
      id: 'mile-1-3',
      title: 'Phase 3: Deployment & Handover',
      description: 'Deploy to production and handover to the operations team.',
      startDate: new Date('2024-12-01'),
      dueDate: new Date('2024-12-31'),
      weight: 10,
      projectId: projects[0].id,
    }
  ];

  for (const milestone of milestones) {
    await prisma.milestone.create({ data: milestone });
  }
  console.log(`Seeded ${milestones.length} milestones.`);

  // Seed Tasks
  const tasks = [
    {
      id: 'task-1-1-1',
      title: 'Backend API Development',
      description: 'Develop all necessary API endpoints for the EPMO system.',
      status: 'IN_PROGRESS' as const,
      startDate: new Date('2024-09-01'),
      endDate: new Date('2024-10-15'),
      weight: 50,
      progress: 40,
      milestoneId: milestones[1].id,
      assigneeIds: [users[2].id], // Bob Williams
    },
    {
      id: 'task-1-1-2',
      title: 'Frontend UI Implementation',
      description: 'Implement all UI components and pages based on the design.',
      status: 'TODO' as const,
      startDate: new Date('2024-09-15'),
      endDate: new Date('2024-11-15'),
      weight: 50,
      progress: 0,
      milestoneId: milestones[1].id,
      assigneeIds: [users[3].id], // Charlie Brown
    }
  ];

  for (const task of tasks) {
    const { assigneeIds, ...taskData } = task;
    await prisma.task.create({
      data: {
        ...taskData,
        assignees: {
          connect: assigneeIds.map(id => ({ id }))
        }
      }
    });
  }
  console.log(`Seeded ${tasks.length} tasks.`);
  
  // Seed Settings
  await prisma.setting.create({
    data: {
      key: 'activeWorkingYear',
      value: '2024/2025'
    }
  });
  console.log('Seeded 1 setting.');

  console.log(`Seeding finished.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
