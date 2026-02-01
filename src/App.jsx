import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ChefHat,
  Trash2,
  Plus,
  ArrowLeft,
  Clock,
  Bell,
  BellOff,
  Play,
  Save,
  X,
  ChevronRight,
} from "lucide-react";

/**
 * Crumbli — single-file Vite-friendly React app
 * - TailwindCSS required in the host project
 * - lucide-react required
 */

// ---------- Time utilities ----------
const pad2 = (n) => String(n).padStart(2, "0");

function formatTimeHM(d) {
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function parseTimeHMToDateToday(hm) {
  // hm: "HH:MM" -> Date set to today at that time
  const now = new Date();
  const [h, m] = hm.split(":").map((x) => Number(x));
  const d = new Date(now);
  d.setSeconds(0, 0);
  d.setHours(Number.isFinite(h) ? h : 0, Number.isFinite(m) ? m : 0, 0, 0);
  return d;
}

function addMinutes(date, minutes) {
  const d = new Date(date);
  d.setMinutes(d.getMinutes() + minutes);
  return d;
}

function subMinutes(date, minutes) {
  return addMinutes(date, -minutes);
}

function clampInt(value, { min = 0, max = 100000 } = {}) {
  const n = Number.parseInt(String(value), 10);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

function uid() {
  return Math.random().toString(16).slice(2) + Date.now().toString(16);
}

// ---------- Default recipe ----------
const DEFAULT_RECIPE = {
  id: "classic-sourdough",
  name: "Classic Sourdough",
  ingredients: `• 500g bread flour
• 350g water (70% hydration)
• 100g active starter
• 10g salt`,
  steps: [
    {
      id: uid(),
      title: "Mix & Autolyse",
      instruction: "Mix flour and water until shaggy. Rest to hydrate.",
      activeMins: 10,
      waitMins: 30,
    },
    {
      id: uid(),
      title: "Add Starter & Salt",
      instruction: "Mix in starter and salt until cohesive.",
      activeMins: 8,
      waitMins: 0,
    },
    {
      id: uid(),
      title: "Bulk Ferment (with folds)",
      instruction:
        "Perform 3 sets of stretch & folds over the first 90 minutes. Then rest until risen.",
      activeMins: 15,
      waitMins: 180,
    },
    {
      id: uid(),
      title: "Pre-shape",
      instruction: "Lightly shape. Rest uncovered to relax the dough.",
      activeMins: 8,
      waitMins: 20,
    },
    {
      id: uid(),
      title: "Final Shape",
      instruction: "Shape tightly and place seam-up in banneton.",
      activeMins: 10,
      waitMins: 0,
    },
    {
      id: uid(),
      title: "Cold Proof",
      instruction: "Cover and proof in the fridge.",
      activeMins: 2,
      waitMins: 720,
    },
    {
      id: uid(),
      title: "Bake",
      instruction:
        "Preheat. Score. Bake in Dutch oven. Remove lid to finish.",
      activeMins: 10,
      waitMins: 45,
    },
    {
      id: uid(),
      title: "Cool",
      instruction: "Let the crumb set before slicing.",
      activeMins: 0,
      waitMins: 60,
    },
  ],
};

// ---------- UI helpers ----------
function cx(...classes) {
  return classes.filter(Boolean).join(" ");
}

function Card({ className = "", children }) {
  return (
    <div
      className={cx(
        "rounded-2xl border border-stone-200 bg-white shadow-sm",
        className
      )}
    >
      {children}
    </div>
  );
}

function IconBadge({ children }) {
  return (
    <div className="grid h-11 w-11 place-items-center rounded-2xl bg-orange-600 text-white shadow-sm">
      {children}
    </div>
  );
}

function Button({
  variant = "primary",
  className = "",
  children,
  ...props
}) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold transition active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed";
  const styles =
    variant === "primary"
      ? "bg-orange-600 text-white shadow-sm hover:bg-orange-700"
      : variant === "ghost"
      ? "bg-transparent text-stone-800 hover:bg-stone-100"
      : variant === "soft"
      ? "bg-orange-50 text-orange-700 hover:bg-orange-100"
      : variant === "danger"
      ? "bg-white text-red-600 border border-stone-200 hover:bg-red-50"
      : "bg-white text-stone-800 border border-stone-200 hover:bg-stone-50";
  return (
    <button className={cx(base, styles, className)} {...props}>
      {children}
    </button>
  );
}

function Input({ label, hint, className = "", ...props }) {
  return (
    <label className={cx("block", className)}>
      <div className="mb-1 flex items-end justify-between gap-3">
        <span className="text-sm font-semibold text-stone-900">{label}</span>
        {hint ? <span className="text-xs text-stone-500">{hint}</span> : null}
      </div>
      <input
        {...props}
        className={cx(
          "w-full rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-900 shadow-sm outline-none placeholder:text-stone-400 focus:border-orange-300 focus:ring-4 focus:ring-orange-100",
          props.disabled ? "bg-stone-50 text-stone-500" : ""
        )}
      />
    </label>
  );
}

function Textarea({ label, hint, className = "", ...props }) {
  return (
    <label className={cx("block", className)}>
      <div className="mb-1 flex items-end justify-between gap-3">
        <span className="text-sm font-semibold text-stone-900">{label}</span>
        {hint ? <span className="text-xs text-stone-500">{hint}</span> : null}
      </div>
      <textarea
        {...props}
        className={cx(
          "min-h-[96px] w-full resize-y rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-900 shadow-sm outline-none placeholder:text-stone-400 focus:border-orange-300 focus:ring-4 focus:ring-orange-100"
        )}
      />
    </label>
  );
}

function Tag({ children, className = "" }) {
  return (
    <span
      className={cx(
        "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold",
        className
      )}
    >
      {children}
    </span>
  );
}

// ---------- Core schedule calculation ----------
// Returns [{...step, startAt: Date, endAt: Date}]
function buildReverseTimeline(steps, readyAt) {
  // Work backwards: endAt of last step equals readyAt.
  let cursor = new Date(readyAt);
  cursor.setSeconds(0, 0);

  const outReversed = [];
  for (let i = steps.length - 1; i >= 0; i--) {
    const s = steps[i];
    const dur = (Number(s.activeMins) || 0) + (Number(s.waitMins) || 0);
    const startAt = subMinutes(cursor, dur);
    const endAt = new Date(cursor);
    outReversed.push({ ...s, startAt, endAt, totalMins: dur });
    cursor = startAt;
  }
  return outReversed.reverse();
}

function getStepStatus(now, step) {
  const t = now.getTime();
  const start = step.startAt.getTime();
  const end = step.endAt.getTime();
  if (t < start) return "upcoming";
  if (t >= start && t < end) return "current";
  return "completed";
}

// ---------- App ----------
export default function App() {
  const [view, setView] = useState("home"); // home | create | schedule
  const [recipes, setRecipes] = useState(() => {
    try {
      const raw = localStorage.getItem("crumbli.recipes.v1");
      if (!raw) return [DEFAULT_RECIPE];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed) || parsed.length === 0) return [DEFAULT_RECIPE];
      return parsed;
    } catch {
      return [DEFAULT_RECIPE];
    }
  });

  const [deleteMode, setDeleteMode] = useState(false);

  const [selectedId, setSelectedId] = useState(() => {
    const first = recipes?.[0]?.id || DEFAULT_RECIPE.id;
    return first;
  });

  const selectedRecipe = useMemo(
    () => recipes.find((r) => r.id === selectedId) || recipes[0],
    [recipes, selectedId]
  );

  // Schedule state
  const [readyTimeHM, setReadyTimeHM] = useState(() => {
    // default: +8 hours (rounded to nearest 5 minutes)
    const now = new Date();
    const d = addMinutes(now, 8 * 60);
    const m = d.getMinutes();
    const rounded = Math.round(m / 5) * 5;
    d.setMinutes(rounded);
    d.setSeconds(0, 0);
    return formatTimeHM(d);
  });

  const [notifyEnabled, setNotifyEnabled] = useState(true);
  const [nowTick, setNowTick] = useState(() => new Date());

  // Create form state
  const [newName, setNewName] = useState("");
  const [newIngredients, setNewIngredients] = useState("");
  const [stepTitle, setStepTitle] = useState("");
  const [stepInstruction, setStepInstruction] = useState("");
  const [stepActive, setStepActive] = useState("10");
  const [stepWait, setStepWait] = useState("30");
  const [draftSteps, setDraftSteps] = useState([]);

  const scrollRef = useRef(null);

  // Persist recipes
  useEffect(() => {
    try {
      localStorage.setItem("crumbli.recipes.v1", JSON.stringify(recipes));
    } catch {
      // ignore
    }
  }, [recipes]);

  // Tick clock for schedule highlighting
  useEffect(() => {
    if (view !== "schedule") return;
    const t = setInterval(() => setNowTick(new Date()), 1000 * 15);
    return () => clearInterval(t);
  }, [view]);

  // Keep selectedId valid if recipes change
  useEffect(() => {
    if (!recipes.some((r) => r.id === selectedId)) {
      setSelectedId(recipes[0]?.id || DEFAULT_RECIPE.id);
    }
  }, [recipes, selectedId]);

  const timeline = useMemo(() => {
    if (!selectedRecipe) return [];
    const readyAt = parseTimeHMToDateToday(readyTimeHM);
    return buildReverseTimeline(selectedRecipe.steps || [], readyAt);
  }, [selectedRecipe, readyTimeHM]);

  const startAt = timeline[0]?.startAt || null;

  function goHome() {
    setView("home");
  }

  function resetCreateForm() {
    setNewName("");
    setNewIngredients("");
    setStepTitle("");
    setStepInstruction("");
    setStepActive("10");
    setStepWait("30");
    setDraftSteps([]);
  }

  function goCreate() {
    setDeleteMode(false);
    resetCreateForm();
    setView("create");
    setTimeout(() => {
      try {
        scrollRef.current?.scrollTo?.({ top: 0, behavior: "smooth" });
      } catch {
        // ignore
      }
    }, 50);
  }

  function goSchedule(recipeId) {
    setDeleteMode(false);
    setSelectedId(recipeId);
    setView("schedule");
  }

  function addDraftStep() {
    const title = stepTitle.trim();
    const instruction = stepInstruction.trim();
    const activeMins = clampInt(stepActive, { min: 0, max: 24 * 60 });
    const waitMins = clampInt(stepWait, { min: 0, max: 7 * 24 * 60 });

    if (!title) return;

    const step = {
      id: uid(),
      title,
      instruction: instruction || "",
      activeMins,
      waitMins,
    };
    setDraftSteps((prev) => [...prev, step]);
    setStepTitle("");
    setStepInstruction("");
    setStepActive("10");
    setStepWait("30");
  }

  function removeDraftStep(stepId) {
    setDraftSteps((prev) => prev.filter((s) => s.id !== stepId));
  }

  function saveRecipe() {
    const name = newName.trim();
    if (!name) return;
    if (draftSteps.length === 0) return;

    const recipe = {
      id: uid(),
      name,
      ingredients: newIngredients.trim(),
      steps: draftSteps,
    };

    setRecipes((prev) => [recipe, ...prev]);
    setSelectedId(recipe.id);
    setView("home");
  }

  function deleteRecipe(recipeId) {
    setRecipes((prev) => prev.filter((r) => r.id !== recipeId));
  }

  // ---------- Layout ----------
  return (
    <div className="min-h-dvh bg-stone-50 text-stone-900">
      <div className="mx-auto max-w-md px-4 pb-10 pt-5">
        {/* App shell */}
        <div
          ref={scrollRef}
          className="rounded-[2rem] border border-stone-200 bg-stone-50/60 p-4 shadow-sm backdrop-blur"
        >
          {/* Header */}
          <div className="flex items-center gap-3">
            <IconBadge>
              <ChefHat className="h-5 w-5" />
            </IconBadge>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-lg font-extrabold tracking-tight text-stone-900">
                  Crumbli
                </h1>
                <Tag className="bg-orange-50 text-orange-700">Sourdough</Tag>
              </div>
              <p className="text-sm text-stone-500">Rise to the occasion.</p>
            </div>

            <div className="ml-auto flex items-center gap-2">
              {view === "home" ? (
                <Button
                  variant={deleteMode ? "soft" : "secondary"}
                  className={cx(
                    "px-3 py-3",
                    deleteMode ? "border border-orange-200" : ""
                  )}
                  onClick={() => setDeleteMode((v) => !v)}
                  aria-label="Toggle delete mode"
                  title="Manage recipes"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  className="px-3 py-3"
                  onClick={() => {
                    if (view === "create") {
                      setView("home");
                    } else if (view === "schedule") {
                      setView("home");
                    } else {
                      setView("home");
                    }
                  }}
                  aria-label="Back"
                  title="Back"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>
              )}
            </div>
          </div>

          <div className="mt-4">
            {view === "home" && (
              <HomeView
                recipes={recipes}
                deleteMode={deleteMode}
                onCreate={goCreate}
                onOpen={(id) => goSchedule(id)}
                onDelete={(id) => deleteRecipe(id)}
              />
            )}

            {view === "create" && (
              <CreateView
                newName={newName}
                setNewName={setNewName}
                newIngredients={newIngredients}
                setNewIngredients={setNewIngredients}
                stepTitle={stepTitle}
                setStepTitle={setStepTitle}
                stepInstruction={stepInstruction}
                setStepInstruction={setStepInstruction}
                stepActive={stepActive}
                setStepActive={setStepActive}
                stepWait={stepWait}
                setStepWait={setStepWait}
                draftSteps={draftSteps}
                onAddStep={addDraftStep}
                onRemoveStep={removeDraftStep}
                onSave={saveRecipe}
                onBack={goHome}
              />
            )}

            {view === "schedule" && selectedRecipe && (
              <ScheduleView
                recipe={selectedRecipe}
                readyTimeHM={readyTimeHM}
                setReadyTimeHM={setReadyTimeHM}
                timeline={timeline}
                startAt={startAt}
                now={nowTick}
                notifyEnabled={notifyEnabled}
                onToggleNotify={() => setNotifyEnabled((v) => !v)}
                onBack={goHome}
              />
            )}
          </div>
        </div>

        {/* Footer hint */}
        <div className="mt-4 px-2 text-center text-xs text-stone-400">
          Crafted for small screens. Big loaves. 🍞
        </div>
      </div>
    </div>
  );
}

// ---------- Home View ----------
function HomeView({ recipes, deleteMode, onCreate, onOpen, onDelete }) {
  return (
    <div>
      <div className="mb-3 flex items-end justify-between">
        <div>
          <h2 className="text-base font-bold text-stone-900">Recipes</h2>
          <p className="text-sm text-stone-500">
            Tap one to schedule your bake.
          </p>
        </div>
        <Button variant="primary" className="px-3 py-3" onClick={onCreate}>
          <Plus className="h-4 w-4" />
          New
        </Button>
      </div>

      <div className="space-y-3">
        {recipes.length === 0 ? (
          <button
            onClick={onCreate}
            className="group w-full rounded-2xl border-2 border-dashed border-stone-200 bg-white px-4 py-10 text-left shadow-sm transition hover:border-orange-200 hover:bg-orange-50/40"
          >
            <div className="flex items-center gap-3">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-stone-100 text-stone-600 group-hover:bg-orange-100 group-hover:text-orange-700">
                <Plus className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-extrabold text-stone-900">
                  Create New Recipe
                </div>
                <div className="text-sm text-stone-500">
                  Build steps, then reverse-plan your day.
                </div>
              </div>
            </div>
          </button>
        ) : (
          recipes.map((r) => (
            <RecipeCard
              key={r.id}
              recipe={r}
              deleteMode={deleteMode}
              onOpen={() => onOpen(r.id)}
              onDelete={() => onDelete(r.id)}
            />
          ))
        )}
      </div>
    </div>
  );
}

function RecipeCard({ recipe, deleteMode, onOpen, onDelete }) {
  const stepsCount = Array.isArray(recipe.steps) ? recipe.steps.length : 0;

  return (
    <Card
      className={cx(
        "relative overflow-hidden p-4 transition",
        deleteMode ? "border-orange-200" : ""
      )}
    >
      <button
        onClick={deleteMode ? undefined : onOpen}
        className={cx(
          "w-full text-left",
          deleteMode ? "cursor-default" : "cursor-pointer"
        )}
        aria-label={`Open recipe ${recipe.name}`}
      >
        <div className="flex items-start gap-3">
          <div
            className={cx(
              "mt-0.5 grid h-10 w-10 place-items-center rounded-2xl border border-stone-200 bg-stone-50 text-stone-700"
            )}
          >
            <Clock className="h-4 w-4" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h3 className="truncate text-sm font-extrabold text-stone-900">
                {recipe.name}
              </h3>
              <Tag className="bg-stone-100 text-stone-700">
                {stepsCount} step{stepsCount === 1 ? "" : "s"}
              </Tag>
            </div>
            <p className="mt-1 line-clamp-2 text-sm text-stone-500">
              {recipe.ingredients?.trim()
                ? recipe.ingredients.trim()
                : "No ingredients listed yet."}
            </p>

            {!deleteMode && (
              <div className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-orange-700">
                Schedule <ChevronRight className="h-4 w-4" />
              </div>
            )}
          </div>
        </div>
      </button>

      {deleteMode && (
        <>
          {/* subtle wiggle */}
          <div className="pointer-events-none absolute inset-0 animate-[wiggle_0.22s_ease-in-out_infinite_alternate] opacity-[0.08]" />
          <div className="mt-4 flex justify-end">
            <Button variant="danger" className="px-3 py-3" onClick={onDelete}>
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
          </div>
        </>
      )}

      <style>{`
        @keyframes wiggle {
          from { transform: rotate(-0.6deg) translateY(0px); }
          to { transform: rotate(0.6deg) translateY(0px); }
        }
      `}</style>
    </Card>
  );
}

// ---------- Create View ----------
function CreateView({
  newName,
  setNewName,
  newIngredients,
  setNewIngredients,
  stepTitle,
  setStepTitle,
  stepInstruction,
  setStepInstruction,
  stepActive,
  setStepActive,
  stepWait,
  setStepWait,
  draftSteps,
  onAddStep,
  onRemoveStep,
  onSave,
  onBack,
}) {
  const canAddStep = stepTitle.trim().length > 0;
  const canSave = newName.trim().length > 0 && draftSteps.length > 0;

  return (
    <div>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-stone-900">Create recipe</h2>
          <p className="text-sm text-stone-500">
            Add steps one by one. Save when ready.
          </p>
        </div>
        <Button variant="ghost" className="px-3 py-3" onClick={onBack}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
      </div>

      <div className="space-y-3">
        <Card className="p-4">
          <div className="space-y-3">
            <Input
              label="Recipe name"
              placeholder="New Zealand Country Loaf"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <Textarea
              label="Ingredients"
              hint="Optional"
              placeholder="• Flour…&#10;• Water…&#10;• Starter…"
              value={newIngredients}
              onChange={(e) => setNewIngredients(e.target.value)}
            />
          </div>
        </Card>

        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-stone-900">
                Add a step
              </h3>
              <p className="text-sm text-stone-500">
                Active minutes + wait minutes.
              </p>
            </div>
            <Tag className="bg-orange-50 text-orange-700">
              Step {draftSteps.length + 1}
            </Tag>
          </div>

          <div className="space-y-3">
            <Input
              label="Step heading"
              placeholder="Stretch & folds"
              value={stepTitle}
              onChange={(e) => setStepTitle(e.target.value)}
            />
            <Textarea
              label="Instruction"
              hint="Optional"
              placeholder="Do 4 folds, then rest."
              value={stepInstruction}
              onChange={(e) => setStepInstruction(e.target.value)}
            />

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Active work"
                hint="minutes"
                type="number"
                min={0}
                value={stepActive}
                onChange={(e) => setStepActive(e.target.value)}
              />
              <Input
                label="Wait time"
                hint="minutes"
                type="number"
                min={0}
                value={stepWait}
                onChange={(e) => setStepWait(e.target.value)}
              />
            </div>

            <Button
              variant="soft"
              className="w-full"
              onClick={onAddStep}
              disabled={!canAddStep}
            >
              <Plus className="h-4 w-4" />
              Add step to recipe
            </Button>
          </div>
        </Card>

        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="text-sm font-extrabold text-stone-900">
              Steps in this recipe
            </h3>
            <Tag className="bg-stone-100 text-stone-700">
              {draftSteps.length}
            </Tag>
          </div>

          {draftSteps.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-200 bg-stone-50 p-4 text-sm text-stone-500">
              Add your first step above.
            </div>
          ) : (
            <div className="space-y-2">
              {draftSteps.map((s, idx) => (
                <div
                  key={s.id}
                  className="flex items-start gap-3 rounded-2xl border border-stone-200 bg-white p-3 shadow-sm"
                >
                  <div className="grid h-9 w-9 place-items-center rounded-2xl bg-stone-100 text-sm font-extrabold text-stone-700">
                    {idx + 1}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="truncate text-sm font-extrabold text-stone-900">
                        {s.title}
                      </div>
                      <Tag className="bg-stone-100 text-stone-700">
                        {Number(s.activeMins) || 0}A + {Number(s.waitMins) || 0}W
                      </Tag>
                    </div>
                    {s.instruction ? (
                      <div className="mt-1 line-clamp-2 text-sm text-stone-500">
                        {s.instruction}
                      </div>
                    ) : null}
                  </div>
                  <button
                    onClick={() => onRemoveStep(s.id)}
                    className="rounded-2xl p-2 text-stone-500 hover:bg-stone-100 hover:text-stone-800"
                    aria-label="Remove step"
                    title="Remove step"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="mt-4 grid grid-cols-2 gap-3">
            <Button variant="secondary" onClick={onBack}>
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
            <Button variant="primary" onClick={onSave} disabled={!canSave}>
              <Save className="h-4 w-4" />
              Save recipe
            </Button>
          </div>

          {!canSave && (
            <p className="mt-3 text-xs text-stone-500">
              Add a recipe name and at least one step to save.
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}

// ---------- Schedule View ----------
function ScheduleView({
  recipe,
  readyTimeHM,
  setReadyTimeHM,
  timeline,
  startAt,
  now,
  notifyEnabled,
  onToggleNotify,
  onBack,
}) {
  const totalMins = useMemo(() => {
    return (recipe.steps || []).reduce((sum, s) => {
      const a = Number(s.activeMins) || 0;
      const w = Number(s.waitMins) || 0;
      return sum + a + w;
    }, 0);
  }, [recipe.steps]);

  const currentIdx = useMemo(() => {
    for (let i = 0; i < timeline.length; i++) {
      if (getStepStatus(now, timeline[i]) === "current") return i;
    }
    return -1;
  }, [now, timeline]);

  return (
    <div>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-base font-bold text-stone-900">
            {recipe.name}
          </h2>
          <p className="text-sm text-stone-500">
            Reverse plan from your target time.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            className="px-3 py-3"
            onClick={onToggleNotify}
            aria-label="Toggle notifications"
            title="Toggle notifications (mock)"
          >
            {notifyEnabled ? (
              <Bell className="h-4 w-4" />
            ) : (
              <BellOff className="h-4 w-4" />
            )}
          </Button>
          <Button variant="ghost" className="px-3 py-3" onClick={onBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </div>
      </div>

      <div className="space-y-3">
        <Card className="p-4">
          <div className="grid gap-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-extrabold text-stone-900">
                  Ready to Eat
                </div>
                <div className="text-sm text-stone-500">
                  Set your finish time.
                </div>
              </div>
              <Tag className="bg-stone-100 text-stone-700">
                {totalMins} min total
              </Tag>
            </div>

            <div className="flex items-center gap-3">
              <input
                type="time"
                value={readyTimeHM}
                onChange={(e) => setReadyTimeHM(e.target.value)}
                className="w-full rounded-2xl border border-stone-200 bg-white px-4 py-3 text-base font-extrabold text-stone-900 shadow-sm outline-none focus:border-orange-300 focus:ring-4 focus:ring-orange-100"
              />
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-orange-600 text-white shadow-sm">
                <Play className="h-5 w-5" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-stone-200 bg-stone-50 p-3">
                <div className="text-xs font-semibold text-stone-500">
                  Start time
                </div>
                <div className="mt-1 text-sm font-extrabold text-stone-900">
                  {startAt ? formatTimeHM(startAt) : "--:--"}
                </div>
              </div>
              <div className="rounded-2xl border border-stone-200 bg-stone-50 p-3">
                <div className="text-xs font-semibold text-stone-500">
                  Now
                </div>
                <div className="mt-1 text-sm font-extrabold text-stone-900">
                  {formatTimeHM(now)}
                </div>
              </div>
            </div>
          </div>
        </Card>

        <div className="space-y-2">
          {timeline.map((s, idx) => {
            const status = getStepStatus(now, s);
            const isCurrent = status === "current";
            const isCompleted = status === "completed";

            return (
              <Card
                key={s.id}
                className={cx(
                  "p-4 transition",
                  isCurrent ? "ring-2 ring-orange-100" : "",
                  isCompleted ? "opacity-70" : ""
                )}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={cx(
                      "grid h-10 w-10 place-items-center rounded-2xl border text-sm font-extrabold",
                      isCurrent
                        ? "border-orange-200 bg-orange-50 text-orange-700"
                        : "border-stone-200 bg-stone-50 text-stone-700"
                    )}
                  >
                    {idx + 1}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <h3
                          className={cx(
                            "truncate text-sm font-extrabold",
                            isCompleted
                              ? "text-stone-500 line-through"
                              : "text-stone-900"
                          )}
                        >
                          {s.title}
                        </h3>
                        <p
                          className={cx(
                            "mt-1 text-sm",
                            isCompleted ? "text-stone-400 line-through" : "text-stone-500"
                          )}
                        >
                          {s.instruction?.trim()
                            ? s.instruction
                            : "No instruction for this step."}
                        </p>
                      </div>

                      <Tag className="bg-stone-800 text-white">
                        {formatTimeHM(s.startAt)}
                      </Tag>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Tag className="bg-stone-100 text-stone-700">
                        {Number(s.activeMins) || 0} min active
                      </Tag>
                      <Tag className="bg-stone-100 text-stone-700">
                        {Number(s.waitMins) || 0} min wait
                      </Tag>

                      {status === "current" && (
                        <Tag className="bg-orange-50 text-orange-700">
                          current
                        </Tag>
                      )}
                      {status === "completed" && (
                        <Tag className="bg-stone-100 text-stone-600">
                          done
                        </Tag>
                      )}
                      {status === "upcoming" && (
                        <Tag className="bg-stone-100 text-stone-600">
                          next
                        </Tag>
                      )}
                    </div>

                    {/* little progress hint for current step */}
                    {isCurrent && (
                      <div className="mt-3 rounded-2xl border border-orange-200 bg-orange-50/60 p-3">
                        <div className="flex items-center justify-between gap-3">
                          <div className="text-xs font-semibold text-stone-700">
                            You are in this step now.
                          </div>
                          <div className="text-xs font-semibold text-orange-700">
                            Ends {formatTimeHM(s.endAt)}
                          </div>
                        </div>
                      </div>
                    )}

                    {idx === currentIdx + 1 && currentIdx !== -1 && (
                      <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-stone-500">
                        <span className="inline-block h-1.5 w-1.5 rounded-full bg-orange-600" />
                        Coming up next.
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        <Card className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-stone-900">
                Ingredients
              </h3>
              <p className="text-sm text-stone-500">
                Handy for the “did I already add salt?” moment.
              </p>
            </div>
            <Tag className="bg-orange-50 text-orange-700">prep</Tag>
          </div>

          <div className="mt-3 whitespace-pre-wrap rounded-2xl border border-stone-200 bg-stone-50 p-3 text-sm text-stone-700">
            {recipe.ingredients?.trim()
              ? recipe.ingredients.trim()
              : "No ingredients listed for this recipe."}
          </div>
        </Card>
      </div>
    </div>
  );
}
