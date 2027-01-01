import { useMemo, useState } from "react";
import { ADMIN_GUIDES, TENANT_GUIDES } from "../data/helpGuides";
import { Badge, Button, Card, Input } from "../components/ui";

interface HelpCentrePageProps {
  role: "ADMIN" | "TENANT";
}

export function HelpCentrePage({ role }: HelpCentrePageProps) {
  const guides = role === "ADMIN" ? ADMIN_GUIDES : TENANT_GUIDES;
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});

  const categories = useMemo(() => {
    const unique = Array.from(new Set(guides.map((g) => g.category)));
    return ["All", ...unique];
  }, [guides]);

  const filteredGuides = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return guides.filter((g) => {
      if (selectedCategory !== "All" && g.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.keywords.some((k) => k.toLowerCase().includes(q)) ||
        g.steps.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [guides, searchQuery, selectedCategory]);

  const toggleGuide = (id: string) => {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0B1739] dark:text-white">
          Help Centre
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {role === "ADMIN"
            ? "Step-by-step guides for managing rooms, tenants, payments, and settings"
            : "Step-by-step guides for managing your profile, documents, bills, and payments"}
        </p>
      </div>

      {/* Search & Category Filters */}
      <div className="space-y-3">
        <Input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search guides by title, category, or keyword..."
        />
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <Button
              key={cat}
              type="button"
              size="sm"
              variant={selectedCategory === cat ? "primary" : "secondary"}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </Button>
          ))}
        </div>
      </div>

      {/* Guides List */}
      {filteredGuides.length === 0 ? (
        <Card className="p-8 text-center space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No guides match &ldquo;{searchQuery}&rdquo;.
          </p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              setSearchQuery("");
              setSelectedCategory("All");
            }}
          >
            Clear filters
          </Button>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredGuides.map((guide) => {
            const isOpen = Boolean(openIds[guide.id]);
            return (
              <Card key={guide.id} className="overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleGuide(guide.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 p-5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-semibold text-[#0B1739] dark:text-white">
                        {guide.title}
                      </h2>
                      <Badge tone="info">{guide.category}</Badge>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 shrink-0">
                    {isOpen ? "Hide" : "View"}
                  </span>
                </button>

                {isOpen && (
                  <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 px-5 py-4 space-y-3">
                    <ol className="list-decimal pl-5 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                      {guide.steps.map((step, idx) => (
                        <li key={idx}>{step}</li>
                      ))}
                    </ol>
                    {guide.note && (
                      <p className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                        {guide.note}
                      </p>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
