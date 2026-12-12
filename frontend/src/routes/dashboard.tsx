import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  ChevronRight,
  CircleDot,
  Clock3,
  Github,
  LayoutDashboard,
  LockKeyhole,
  Menu,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { PipelineCanvas } from "@/components/dashboard/PipelineCanvas";
import { CreateProjectModal } from "@/components/dashboard/CreateProjectModal";
import { CommandPalette } from "@/components/dashboard/CommandPalette";
import { NexopsLogo } from "@/components/NexopsLogo";
import { listPipelines, listProjects, rerunPipeline } from "@/lib/api";
import type { Pipeline, Project } from "@/lib/types";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "NEXOPS · Operations" },
      { name: "description", content: "Next-Generation Operations Intelligence — Autonomous DevSecOps Platform." },
    ],
  }),
  component: Dashboard,
});
type View = "overview" | "repositories" | "incidents" | "agents" | "security";
type Incident = {
  id: string;
  repo: string;
  branch: string;
  category: string;
  severity: "critical" | "high" | "medium";
  status: "healing" | "approval" | "resolved";
  summary: string;
  age: string;
  sha: string;
};
type Agent = {
  name: string;
  role: string;
  status: "active" | "idle" | "complete";
  task: string;
  load: number;
};

const demoProjects: Project[] = [
  { id: "proj-payments", github_repo: "acme/payments-api", created_at: "2026-12-11T08:20:00Z" },
  { id: "proj-console", github_repo: "acme/edge-console", created_at: "2026-12-08T14:10:00Z" },
  { id: "proj-infra", github_repo: "acme/platform-infra", created_at: "2026-12-03T09:40:00Z" },
];
const demoPipelines: Pipeline[] = [
  {
    id: "run-9f31a2",
    project_id: "proj-payments",
    commit_sha: "9f31a2d7f1c2",
    branch: "main",
    status: "healing",
    triggered_at: "2026-12-12T06:30:00Z",
    completed_at: null,
  },
  {
    id: "run-4b18e0",
    project_id: "proj-console",
    commit_sha: "4b18e0a2ce1f",
    branch: "main",
    status: "promoted",
    triggered_at: "2026-12-12T05:58:00Z",
    completed_at: "2026-12-12T06:02:00Z",
  },
  {
    id: "run-781c9d",
    project_id: "proj-infra",
    commit_sha: "781c9d2b1a88",
    branch: "release",
    status: "failed",
    triggered_at: "2026-12-11T22:14:00Z",
    completed_at: "2026-12-11T22:19:00Z",
  },
  {
    id: "run-2d11f6",
    project_id: "proj-payments",
    commit_sha: "2d11f6ac7b10",
    branch: "main",
    status: "promoted",
    triggered_at: "2026-12-11T18:02:00Z",
    completed_at: "2026-12-11T18:07:00Z",
  },
];
const incidents: Incident[] = [
  {
    id: "INC-1048",
    repo: "acme/payments-api",
    branch: "main",
    category: "Dependency conflict",
    severity: "high",
    status: "healing",
    summary: "@acme/ledger 4.2.0 conflicts with Node 22 runtime",
    age: "6m ago",
    sha: "9f31a2d",
  },
  {
    id: "INC-1047",
    repo: "acme/edge-console",
    branch: "main",
    category: "Workflow failure",
    severity: "medium",
    status: "resolved",
    summary: "Cache restore step returned an empty key",
    age: "38m ago",
    sha: "4b18e0a",
  },
  {
    id: "INC-1046",
    repo: "acme/platform-infra",
    branch: "release",
    category: "Terraform validation",
    severity: "critical",
    status: "approval",
    summary: "IAM policy grants wildcard resource access",
    age: "2h ago",
    sha: "781c9d2",
  },
  {
    id: "INC-1045",
    repo: "acme/payments-api",
    branch: "main",
    category: "Test failure",
    severity: "medium",
    status: "resolved",
    summary: "Flaky settlement integration test retried successfully",
    age: "5h ago",
    sha: "2d11f6a",
  },
];
const agents: Agent[] = [
  {
    name: "Orchestrator",
    role: "Lifecycle control",
    status: "active",
    task: "Coordinating INC-1048",
    load: 82,
  },
  {
    name: "Log Analysis",
    role: "Failure forensics",
    status: "active",
    task: "Finding earliest meaningful error",
    load: 64,
  },
  {
    name: "Dependency Intelligence",
    role: "Package graph",
    status: "active",
    task: "Checking lockfile compatibility",
    load: 48,
  },
  {
    name: "Security Analysis",
    role: "DevSecOps scanning",
    status: "idle",
    task: "Standing by",
    load: 12,
  },
  {
    name: "Repair Agent",
    role: "Minimal patching",
    status: "complete",
    task: "Validated INC-1047 patch",
    load: 100,
  },
  {
    name: "Validation Agent",
    role: "Evidence gate",
    status: "active",
    task: "Running isolated checks",
    load: 71,
  },
];
const nav: { id: View; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "repositories", label: "Repositories", icon: Github },
  { id: "incidents", label: "Incidents", icon: AlertTriangle },
  { id: "agents", label: "Agent command center", icon: Bot },
  { id: "security", label: "Security", icon: ShieldCheck },
];

function Dashboard() {
  const [view, setView] = useState<View>("overview");
  const [projects, setProjects] = useState<Project[]>(demoProjects);
  const [pipelines, setPipelines] = useState<Pipeline[]>(demoPipelines);
  const [demoMode, setDemoMode] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [search, setSearch] = useState("");
  const refresh = async () => {
    try {
      const liveProjects = await listProjects();
      const lists = await Promise.all(liveProjects.map((p) => listPipelines(p.id).catch(() => [])));
      const livePipelines = lists.flat();
      if (liveProjects.length || livePipelines.length) {
        setProjects(liveProjects);
        setPipelines(livePipelines);
        setDemoMode(false);
      } else setDemoMode(true);
    } catch {
      setDemoMode(true);
    }
  };
  useEffect(() => {
    void refresh();
  }, []);
  const filtered = incidents.filter((i) =>
    `${i.id} ${i.repo} ${i.category} ${i.summary}`.toLowerCase().includes(search.toLowerCase()),
  );
  const activePipeline = pipelines[0];
  const handleRerun = async () => {
    if (!activePipeline || demoMode) {
      toast.success("Demo recovery queued", {
        description: "The simulated workflow will continue through validation.",
      });
      return;
    }
    try {
      await rerunPipeline(activePipeline.id);
      toast.success("Recovery attempt queued");
      void refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Unable to queue recovery");
    }
  };
  return (
    <div className="min-h-screen bg-[#080b12] text-slate-100">
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/[0.07] bg-[#080b12]/90 px-4 backdrop-blur-xl md:px-7">
        <div className="flex items-center gap-3">
          <button
            className="rounded-lg p-2 text-slate-400 hover:bg-white/[0.06] md:hidden"
            onClick={() => setMobileNav(!mobileNav)}
            aria-label="Toggle navigation"
          >
            {mobileNav ? <X size={19} /> : <Menu size={19} />}
          </button>
          <div className="flex items-center gap-2.5">
            <NexopsLogo size={32} />
            <span className="text-lg font-semibold tracking-tight">
              NEXOPS<span className="text-cyan-400">.</span>
            </span>
          </div>
          <div className="hidden h-5 w-px bg-white/10 md:block" />
          <span className="hidden text-xs text-slate-500 md:block">Operations workspace</span>
        </div>
        <div className="flex items-center gap-2 md:gap-4">
          <div className="hidden items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/[0.07] px-3 py-1.5 text-[11px] text-emerald-200 sm:flex">
            <CircleDot size={12} className="animate-pulse" />{" "}
            {demoMode ? "Demo data" : "Live connected"}
          </div>
          <span className="hidden lg:inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 text-[11px] font-mono text-slate-400">
            Ctrl+K
          </span>
          <button
            onClick={() => void refresh()}
            className="rounded-lg p-2 text-slate-400 hover:bg-white/[0.06] hover:text-white"
            title="Refresh data"
          >
            <RefreshCw size={17} />
          </button>
          <button className="hidden rounded-lg border border-white/10 px-3 py-1.5 text-xs text-slate-300 hover:border-white/20 hover:text-white sm:block">
            Settings
          </button>
          <div className="grid h-8 w-8 place-items-center rounded-full bg-violet-400/20 text-xs font-semibold text-violet-200">
            AS
          </div>
        </div>
      </header>
      <div className="flex">
        <aside
          className={`${mobileNav ? "absolute inset-x-0 top-16 z-20 flex" : "hidden"} min-h-[calc(100vh-4rem)] w-full flex-col border-r border-white/[0.07] bg-[#0b0f18] p-3 md:sticky md:top-16 md:flex md:h-[calc(100vh-4rem)] md:w-64 md:shrink-0`}
        >
          <div className="mb-5 px-3 pt-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-600">
            Workspace
          </div>
          <nav className="space-y-1">
            {nav.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => {
                  setView(id);
                  setMobileNav(false);
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition ${view === id ? "bg-emerald-300/10 text-emerald-200" : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-100"}`}
              >
                <Icon size={17} />
                {label}
                {id === "incidents" && (
                  <span className="ml-auto rounded-full bg-rose-400/15 px-2 py-0.5 text-[10px] text-rose-300">
                    4
                  </span>
                )}
              </button>
            ))}
          </nav>
          <div className="mt-8 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-600">
            Connected repos
          </div>
          <div className="mt-3 space-y-1">
            {projects.map((p) => (
              <button
                key={p.id}
                onClick={() => setView("repositories")}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-slate-400 hover:bg-white/[0.04] hover:text-white"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                {p.github_repo}
                <span className="ml-auto text-[10px] text-slate-600">›</span>
              </button>
            ))}
          </div>
          <div className="mt-auto rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
              <LockKeyhole size={13} className="text-emerald-300" /> Workspace protected
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
              Least-privilege access and isolated repair runs are enabled.
            </p>
          </div>
        </aside>
        <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">
          <div className="mx-auto max-w-[1500px]">
            <div className="mb-8 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
              <div>
                <div className="mb-2 flex items-center gap-2 text-xs text-slate-500">
                  <span>Workspace</span>
                  <ChevronRight size={13} />
                  <span className="text-slate-300">Operations</span>
                </div>
                <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
                  {nav.find((n) => n.id === view)?.label}
                </h1>
                <p className="mt-2 max-w-2xl text-sm text-slate-500">
                  Observe pipeline reliability, understand failures, and approve evidence-backed
                  repairs.
                </p>
              </div>
              <div className="flex gap-2">
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-2.5 text-slate-600" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search incidents…"
                    className="h-9 w-48 rounded-lg border border-white/10 bg-white/[0.03] pl-9 pr-3 text-xs text-slate-200 outline-none placeholder:text-slate-600 focus:border-emerald-300/40"
                  />
                </div>
                <button
                  onClick={() => setCreateOpen(true)}
                  className="flex h-9 items-center gap-2 rounded-lg bg-emerald-300 px-3 text-xs font-semibold text-[#06110c] hover:bg-emerald-200"
                >
                  <Plus size={15} /> Connect repo
                </button>
              </div>
            </div>
            {view === "overview" && (
              <Overview
                projects={projects}
                pipelines={pipelines}
                activePipeline={activePipeline}
                onRerun={handleRerun}
                onNavigate={setView}
              />
            )}
            {view === "repositories" && (
              <Repositories
                projects={projects}
                pipelines={pipelines}
                onConnect={() => setCreateOpen(true)}
              />
            )}
            {view === "incidents" && <Incidents items={filtered} onRerun={handleRerun} />}
            {view === "agents" && <AgentsView pipelineId={activePipeline?.id ?? "demo"} />}
            {view === "security" && <SecurityView projects={projects} />}
          </div>
        </main>
      </div>
      <CreateProjectModal open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}

function Stat({
  label,
  value,
  detail,
  icon: Icon,
  tone = "emerald",
}: {
  label: string;
  value: string;
  detail: string;
  icon: typeof Activity;
  tone?: "emerald" | "violet" | "amber" | "rose";
}) {
  const c = {
    emerald: "text-emerald-300 bg-emerald-300/10",
    violet: "text-violet-300 bg-violet-300/10",
    amber: "text-amber-300 bg-amber-300/10",
    rose: "text-rose-300 bg-rose-300/10",
  };
  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
      <div className="flex items-start justify-between">
        <span className="text-xs text-slate-500">{label}</span>
        <span className={`grid h-7 w-7 place-items-center rounded-lg ${c[tone]}`}>
          <Icon size={15} />
        </span>
      </div>
      <div className="mt-4 text-2xl font-semibold tracking-tight">{value}</div>
      <div className="mt-1 text-[11px] text-slate-500">{detail}</div>
    </div>
  );
}
function Queue({ color, title, detail }: { color: string; title: string; detail: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className={`h-2 w-2 rounded-full ${color}`} />
      <div>
        <div className="text-xs text-slate-300">{title}</div>
        <div className="mt-1 text-[11px] text-slate-600">{detail}</div>
      </div>
    </div>
  );
}
function IncidentRow({ i }: { i: Incident }) {
  return (
    <div className="flex items-center gap-3 px-5 py-3.5">
      <div
        className={`grid h-7 w-7 place-items-center rounded-lg ${i.severity === "critical" ? "bg-rose-300/10 text-rose-300" : i.severity === "high" ? "bg-amber-300/10 text-amber-300" : "bg-sky-300/10 text-sky-300"}`}
      >
        <AlertTriangle size={14} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-mono text-slate-500">{i.id}</span>
          <span className="truncate text-slate-300">{i.summary}</span>
        </div>
        <div className="mt-1 flex gap-2 text-[10px] text-slate-600">
          <span>{i.repo}</span>
          <span>·</span>
          <span>{i.category}</span>
        </div>
      </div>
      <span
        className={`hidden rounded-full px-2 py-1 text-[10px] sm:block ${i.status === "resolved" ? "bg-emerald-300/10 text-emerald-200" : i.status === "approval" ? "bg-amber-300/10 text-amber-200" : "bg-violet-300/10 text-violet-200"}`}
      >
        {i.status}
      </span>
      <span className="text-[10px] text-slate-600">{i.age}</span>
    </div>
  );
}

function Overview({
  projects,
  pipelines,
  activePipeline,
  onRerun,
  onNavigate,
}: {
  projects: Project[];
  pipelines: Pipeline[];
  activePipeline?: Pipeline;
  onRerun: () => void;
  onNavigate: (v: View) => void;
}) {
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Repositories"
          value={`${projects.length}`}
          detail="All systems connected"
          icon={Github}
        />
        <Stat
          label="Pipeline success"
          value="96.4%"
          detail="↑ 4.2% vs last 30 days"
          icon={CheckCircle2}
        />
        <Stat
          label="Auto-repaired"
          value="28"
          detail="86% verified first attempt"
          icon={Sparkles}
          tone="violet"
        />
        <Stat
          label="Mean recovery time"
          value="8m 42s"
          detail="↓ 31% vs last month"
          icon={Clock3}
          tone="amber"
        />
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <section className="overflow-hidden rounded-xl border border-white/[0.07] bg-white/[0.025]">
          <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
            <div>
              <h2 className="text-sm font-medium">Pipeline reliability</h2>
              <p className="mt-1 text-xs text-slate-500">Successful runs across the last 14 days</p>
            </div>
            <span className="rounded-md bg-emerald-300/10 px-2 py-1 text-[10px] text-emerald-200">
              +12.8%
            </span>
          </div>
          <div className="flex h-52 items-end gap-2 px-5 py-5">
            {[38, 52, 45, 60, 57, 72, 64, 69, 78, 74, 83, 79, 88, 94].map((h, n) => (
              <div key={n} className="group flex h-full flex-1 flex-col justify-end gap-2">
                <div
                  className="relative rounded-t bg-gradient-to-t from-emerald-300/30 to-emerald-200/80 transition group-hover:from-emerald-300/60"
                  style={{ height: `${h}%` }}
                />
                <span className="text-center text-[9px] text-slate-600">
                  {n % 2 === 0 ? `D${n + 1}` : ""}
                </span>
              </div>
            ))}
          </div>
        </section>
        <section className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-5">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-sm font-medium">Recovery queue</h2>
              <p className="mt-1 text-xs text-slate-500">
                Evidence-backed actions requiring attention
              </p>
            </div>
            <button
              onClick={() => onNavigate("incidents")}
              className="text-[11px] text-emerald-300"
            >
              View all
            </button>
          </div>
          <div className="mt-5 space-y-4">
            <Queue
              color="bg-rose-300"
              title="1 critical security finding"
              detail="platform-infra · approval needed"
            />
            <Queue
              color="bg-amber-300"
              title="1 repair in progress"
              detail="payments-api · iteration 1/3"
            />
            <Queue
              color="bg-emerald-300"
              title="2 fixes verified"
              detail="Ready for pull request creation"
            />
          </div>
        </section>
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        <section className="rounded-xl border border-white/[0.07] bg-white/[0.025]">
          <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
            <div>
              <h2 className="text-sm font-medium">Recent incidents</h2>
              <p className="mt-1 text-xs text-slate-500">Latest events from connected workflows</p>
            </div>
            <button
              onClick={() => onNavigate("incidents")}
              className="text-[11px] text-emerald-300"
            >
              Open incident log <ArrowUpRight size={12} className="inline" />
            </button>
          </div>
          <div className="divide-y divide-white/[0.06]">
            {incidents.slice(0, 3).map((i) => (
              <IncidentRow key={i.id} i={i} />
            ))}
          </div>
        </section>
        <section className="rounded-xl border border-white/[0.07] bg-white/[0.025]">
          <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
            <div>
              <h2 className="text-sm font-medium">Live command center</h2>
              <p className="mt-1 text-xs text-slate-500">
                Agent execution for {activePipeline?.id ?? "demo run"}
              </p>
            </div>
            <button onClick={() => onNavigate("agents")} className="text-[11px] text-emerald-300">
              Inspect
            </button>
          </div>
          <div className="p-5">
            <div className="mb-5 flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-violet-400/10 text-violet-300">
                <Bot size={19} />
              </div>
              <div>
                <div className="text-sm font-medium">Orchestrator is active</div>
                <div className="mt-1 text-xs text-slate-500">Delegating 3 specialist agents</div>
              </div>
              <span className="ml-auto h-2 w-2 animate-pulse rounded-full bg-emerald-300" />
            </div>
            <div className="space-y-3">
              {agents.slice(0, 4).map((a) => (
                <div key={a.name} className="flex items-center gap-3">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${a.status === "active" ? "bg-emerald-300" : a.status === "complete" ? "bg-violet-300" : "bg-slate-600"}`}
                  />
                  <span className="w-36 truncate text-xs text-slate-300">{a.name}</span>
                  <div className="h-1.5 flex-1 rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full bg-emerald-300/70"
                      style={{ width: `${a.load}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-600">{a.status}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
      <div className="rounded-xl border border-emerald-300/15 bg-emerald-300/[0.04] p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-300/10 text-emerald-300">
              <Sparkles size={19} />
            </div>
            <div>
              <h2 className="text-sm font-medium">Autonomous repair is running</h2>
              <p className="mt-1 text-xs text-slate-500">
                Validation only promotes changes with test evidence.
              </p>
            </div>
          </div>
          <button
            onClick={onRerun}
            className="rounded-lg border border-emerald-300/25 px-3 py-2 text-xs text-emerald-200 hover:bg-emerald-300/10"
          >
            Trigger recovery run
          </button>
        </div>
      </div>
    </div>
  );
}

function Repositories({
  projects,
  pipelines,
  onConnect,
}: {
  projects: Project[];
  pipelines: Pipeline[];
  onConnect: () => void;
}) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {projects.map((p) => {
        const runs = pipelines.filter((x) => x.project_id === p.id);
        return (
          <div key={p.id} className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-5">
            <div className="flex items-start justify-between">
              <div className="grid h-9 w-9 place-items-center rounded-lg bg-white/[0.06] text-slate-300">
                <Github size={17} />
              </div>
              <span className="text-[10px] text-emerald-200">● monitored</span>
            </div>
            <h3 className="mt-5 text-sm font-medium">{p.github_repo}</h3>
            <p className="mt-1 text-xs text-slate-600">main · {runs.length || 12} workflow runs</p>
            <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-4">
              <span className="text-[10px] text-slate-500">Health score</span>
              <span className="text-sm font-semibold text-emerald-200">
                {p.id === "proj-infra" ? "82" : "98"}
                <span className="text-[10px] font-normal text-slate-600"> /100</span>
              </span>
            </div>
          </div>
        );
      })}
      <button
        onClick={onConnect}
        className="flex min-h-[190px] flex-col items-center justify-center rounded-xl border border-dashed border-white/10 text-slate-500 hover:border-emerald-300/30 hover:text-emerald-200"
      >
        <Plus size={22} />
        <span className="mt-3 text-xs">Connect another repository</span>
      </button>
    </div>
  );
}
function Incidents({ items, onRerun }: { items: Incident[]; onRerun: () => void }) {
  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.07] bg-white/[0.025]">
      <div className="flex flex-col justify-between gap-3 border-b border-white/[0.07] px-5 py-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-sm font-medium">Incident history</h2>
          <p className="mt-1 text-xs text-slate-500">
            Every repair has an evidence trail and approval gate.
          </p>
        </div>
        <button
          onClick={onRerun}
          className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:border-emerald-300/30"
        >
          <RefreshCw size={13} /> Re-run selected
        </button>
      </div>
      <div className="divide-y divide-white/[0.06]">
        {items.map((i) => (
          <div
            key={i.id}
            className="grid gap-3 px-5 py-5 md:grid-cols-[110px_1fr_150px_100px] md:items-center"
          >
            <div className="font-mono text-xs text-slate-500">
              {i.id}
              <div className="mt-1 text-[10px] text-slate-700">{i.age}</div>
            </div>
            <div>
              <div className="text-sm text-slate-200">{i.summary}</div>
              <div className="mt-2 flex flex-wrap gap-2 text-[10px] text-slate-500">
                <span className="rounded bg-white/[0.05] px-2 py-1">{i.repo}</span>
                <span className="rounded bg-white/[0.05] px-2 py-1">{i.branch}</span>
                <span className="rounded bg-white/[0.05] px-2 py-1">{i.category}</span>
              </div>
            </div>
            <div className="text-xs text-slate-400">
              <span className="text-slate-600">Status</span>
              <br />
              <span
                className={
                  i.status === "resolved"
                    ? "text-emerald-200"
                    : i.status === "approval"
                      ? "text-amber-200"
                      : "text-violet-200"
                }
              >
                {i.status}
              </span>
            </div>
            <span
              className={`rounded-full px-2 py-1 text-[10px] ${i.severity === "critical" ? "bg-rose-300/10 text-rose-200" : i.severity === "high" ? "bg-amber-300/10 text-amber-200" : "bg-sky-300/10 text-sky-200"}`}
            >
              {i.severity}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
function AgentsView({ pipelineId }: { pipelineId: string }) {
  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-medium">Execution graph · {pipelineId}</h2>
            <p className="mt-1 text-xs text-slate-500">
              Orchestration events appear here as workers publish evidence.
            </p>
          </div>
          <span className="text-[11px] text-emerald-200">● Live stream</span>
        </div>
        <div className="h-[420px] overflow-hidden rounded-lg border border-white/[0.06] bg-[#080b12]">
          <PipelineCanvas pipelineId={pipelineId} />
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {agents.map((a) => (
          <div key={a.name} className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-violet-300/10 text-violet-300">
                  <Bot size={16} />
                </div>
                <div>
                  <div className="text-sm text-slate-200">{a.name}</div>
                  <div className="mt-1 text-[10px] text-slate-600">{a.role}</div>
                </div>
              </div>
              <span className="rounded-full bg-emerald-300/10 px-2 py-1 text-[10px] text-emerald-200">
                {a.status}
              </span>
            </div>
            <div className="mt-5 text-xs text-slate-400">{a.task}</div>
            <div className="mt-3 h-1 rounded-full bg-white/[0.06]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-300 to-emerald-300"
                style={{ width: `${a.load}%` }}
              />
            </div>
            <div className="mt-2 text-right text-[10px] text-slate-600">{a.load}% utilization</div>
          </div>
        ))}
      </div>
    </div>
  );
}
function SecurityView({ projects }: { projects: Project[] }) {
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Security score"
          value="91 / 100"
          detail="Transparent weighted score"
          icon={ShieldCheck}
        />
        <Stat
          label="Critical"
          value="1"
          detail="Approval required"
          icon={AlertTriangle}
          tone="rose"
        />
        <Stat
          label="High"
          value="3"
          detail="Across 2 repositories"
          icon={LockKeyhole}
          tone="amber"
        />
        <Stat label="Scans verified" value="100%" detail="Last scan 4m ago" icon={CheckCircle2} />
      </div>
      <div className="rounded-xl border border-white/[0.07] bg-white/[0.025]">
        <div className="border-b border-white/[0.07] px-5 py-4">
          <h2 className="text-sm font-medium">Security findings</h2>
          <p className="mt-1 text-xs text-slate-500">
            Evidence from dependency, secret, container, and policy checks.
          </p>
        </div>
        <div className="divide-y divide-white/[0.06]">
          {[
            {
              sev: "critical",
              title: "Wildcard IAM resource permission",
              repo: projects[2]?.github_repo ?? "platform-infra",
              tool: "Semgrep · IaC",
            },
            {
              sev: "high",
              title: "Outdated base image contains 3 CVEs",
              repo: projects[0]?.github_repo ?? "payments-api",
              tool: "Trivy · Container",
            },
            {
              sev: "high",
              title: "Transitive dependency has known advisory",
              repo: projects[0]?.github_repo ?? "payments-api",
              tool: "OSV · Dependency",
            },
            {
              sev: "medium",
              title: "Workflow token permissions are broad",
              repo: projects[1]?.github_repo ?? "edge-console",
              tool: "Policy · Actions",
            },
          ].map((f) => (
            <div key={f.title} className="flex items-center gap-4 px-5 py-4">
              <div
                className={`grid h-8 w-8 place-items-center rounded-lg ${f.sev === "critical" ? "bg-rose-300/10 text-rose-300" : f.sev === "high" ? "bg-amber-300/10 text-amber-300" : "bg-sky-300/10 text-sky-300"}`}
              >
                <ShieldCheck size={15} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm text-slate-200">{f.title}</div>
                <div className="mt-1 text-[11px] text-slate-600">
                  {f.repo} · {f.tool}
                </div>
              </div>
              <span className="rounded-full bg-white/[0.06] px-2 py-1 text-[10px] uppercase text-slate-300">
                {f.sev}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
