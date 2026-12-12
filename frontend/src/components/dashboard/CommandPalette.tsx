import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Search, Shield, Cpu, GitBranch, AlertTriangle, Activity, Plus, RefreshCw } from "lucide-react";

interface CommandPaletteProps {
  onNavigate: (view: string) => void;
  onConnectRepo: () => void;
  onRefresh: () => void;
}

const COMMANDS = [
  { id: "overview", label: "Go to Overview", group: "Navigation", icon: Activity },
  { id: "repositories", label: "Go to Repositories", group: "Navigation", icon: GitBranch },
  { id: "incidents", label: "Go to Incidents", group: "Navigation", icon: AlertTriangle },
  { id: "agents", label: "Go to Agent Command Center", group: "Navigation", icon: Cpu },
  { id: "security", label: "Go to Security", group: "Navigation", icon: Shield },
  { id: "intelligence", label: "Go to Engineering Intelligence (4.0)", group: "Navigation", icon: Cpu },
  { id: "action:connect", label: "Connect GitHub Repository", group: "Actions", icon: Plus },
  { id: "action:refresh", label: "Refresh Workspace Data", group: "Actions", icon: RefreshCw },
];

export function CommandPalette({ onNavigate, onConnectRepo, onRefresh }: CommandPaletteProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filtered = COMMANDS.filter((c) =>
    c.label.toLowerCase().includes(query.toLowerCase())
  );

  const handleSelect = (id: string) => {
    setOpen(false);
    setQuery("");
    if (id === "action:connect") {
      onConnectRepo();
    } else if (id === "action:refresh") {
      onRefresh();
    } else {
      onNavigate(id);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-[520px] p-0 overflow-hidden bg-[#0B1224] border-white/10 text-slate-100">
        <DialogHeader className="sr-only">
          <DialogTitle>Command Palette</DialogTitle>
        </DialogHeader>
        <div className="flex items-center border-b border-white/10 px-3">
          <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command or jump to a view..."
            className="border-0 bg-transparent focus-visible:ring-0 text-sm h-11 text-slate-100 placeholder:text-slate-500"
            autoFocus
          />
          <kbd className="text-[10px] font-mono text-slate-500 border border-white/10 rounded px-1.5 py-0.5">
            ESC
          </kbd>
        </div>
        <div className="max-h-72 overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-6">No matching commands.</p>
          ) : (
            filtered.map((cmd) => {
              const Icon = cmd.icon;
              return (
                <button
                  key={cmd.id}
                  onClick={() => handleSelect(cmd.id)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-left text-sm text-slate-300 hover:bg-blue-500/15 hover:text-white transition"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 text-cyan-400" />
                    {cmd.label}
                  </span>
                  <span className="text-[10px] uppercase tracking-wider text-slate-500">
                    {cmd.group}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
