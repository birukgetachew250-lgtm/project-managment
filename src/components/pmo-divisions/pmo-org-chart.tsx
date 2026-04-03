"use client";

import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { FolderKanban, User2, Building2, ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

type Project = {
  id: string;
  name: string;
  status: { name: string } | null;
};

type ProjectManager = {
  id: string;
  name: string;
  avatar: string | null;
  Project: Project[];
};

const STATUS_COLORS: Record<string, string> = {
  Active:       "bg-green-100 text-green-700",
  Completed:    "bg-blue-100 text-blue-700",
  Pending:      "bg-yellow-100 text-yellow-700",
  Parked:       "bg-gray-100 text-gray-600",
  "On Handover":"bg-purple-100 text-purple-700",
};

function initials(name: string) {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

export function PmoOrgChart({ projectManagers }: { projectManagers: ProjectManager[] }) {
  if (!projectManagers || projectManagers.length === 0) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        <Building2 className="mx-auto h-10 w-10 mb-3 opacity-30" />
        <p>No project managers found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Legend */}
      <div className="flex items-center gap-6 text-xs text-muted-foreground bg-muted/50 rounded-lg px-4 py-2.5">
        <span className="flex items-center gap-1.5"><span className="inline-block w-3 h-3 rounded-full bg-primary/80" />PMO Office</span>
        <span className="flex items-center gap-1.5"><span className="inline-block w-3 h-3 rounded-full bg-blue-500/70" />Project Manager</span>
        <span className="flex items-center gap-1.5"><span className="inline-block w-3 h-3 rounded-full bg-green-500/70" />Project</span>
      </div>

      {/* PMO Office Node */}
      <div className="flex items-start gap-3">
        <div className="flex flex-col items-center">
          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center shadow-md">
            <Building2 className="h-5 w-5 text-white" />
          </div>
          {projectManagers.length > 0 && (
            <div className="w-0.5 h-4 bg-primary/30 mt-1" />
          )}
        </div>
        <div className="flex-1 mt-1.5">
          <div className="inline-flex items-center gap-3 bg-primary/10 border border-primary/20 rounded-xl px-4 py-2.5">
            <div>
              <p className="font-bold text-primary text-sm">Zemen Bank PMO</p>
              <p className="text-xs text-muted-foreground">Enterprise Project Management Office</p>
            </div>
          </div>
        </div>
      </div>

      {/* Project Managers */}
      <div className="ml-5 border-l-2 border-primary/20 pl-8 space-y-5">
        {projectManagers.map((pm) => (
          <div key={pm.id}>
            {/* PM Node */}
            <div className="flex items-start gap-3 mb-3">
              <div className="flex flex-col items-center -ml-[calc(2rem+5px)]">
                <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center shadow">
                  <User2 className="h-4 w-4 text-white" />
                </div>
                {pm.Project.length > 0 && <div className="w-0.5 h-3 bg-blue-200 mt-1" />}
              </div>
              <div className="flex items-center gap-2">
                <Avatar className="w-7 h-7">
                  <AvatarImage src={pm.avatar ?? undefined} />
                  <AvatarFallback className="text-[10px] bg-blue-100 text-blue-700 font-bold">{initials(pm.name)}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-semibold">{pm.name}</p>
                  <p className="text-xs text-muted-foreground">Project Manager · {pm.Project.length} project{pm.Project.length !== 1 ? 's' : ''}</p>
                </div>
              </div>
            </div>

            {/* Projects */}
            {pm.Project.length > 0 && (
              <div className="ml-6 border-l-2 border-blue-100 pl-6 space-y-2">
                {pm.Project.map((proj) => (
                  <Link key={proj.id} href={`/projects/${proj.id}`} className="group flex items-center gap-3 rounded-lg border border-transparent hover:border-primary/20 hover:bg-primary/5 px-3 py-2 transition-all">
                    <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                      <FolderKanban className="h-3 w-3 text-green-600" />
                    </div>
                    <span className="text-sm font-medium group-hover:text-primary transition-colors flex-1 truncate">{proj.name}</span>
                    {proj.status && (
                      <Badge variant="outline" className={cn("text-[10px] px-1.5 py-0 border-0", STATUS_COLORS[proj.status.name] ?? "bg-gray-100 text-gray-600")}>
                        {proj.status.name}
                      </Badge>
                    )}
                    <ChevronRight className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                  </Link>
                ))}
              </div>
            )}
            {pm.Project.length === 0 && (
              <p className="ml-6 text-xs text-muted-foreground italic">No projects assigned.</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
