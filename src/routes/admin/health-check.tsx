import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Car,
  Download,
  FilePlus2,
  Printer,
  Save,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { deleteHealthCheck, getHealthChecks, saveHealthCheck } from "@/lib/server-fns";
import {
  createBlankHealthCheck,
  generateHealthCheckHTML,
  INSPECTION_SECTIONS,
  SERVICE_OPERATIONS,
  type HealthCheckFormData,
  type InspectionStatus,
  type SavedHealthCheck,
} from "@/lib/health-check";

export const Route = createFileRoute("/admin/health-check")({
  component: HealthCheckPage,
});

function getToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("admin_token");
}

function formatDate(value: string) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-GB");
}

function HealthCheckPage() {
  const [token, setToken] = useState<string | null>(null);
  const [records, setRecords] = useState<SavedHealthCheck[]>([]);
  const [form, setForm] = useState<HealthCheckFormData>(createBlankHealthCheck);
  const [recordId, setRecordId] = useState<string | undefined>();
  const [deletingRecordId, setDeletingRecordId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [savedMessage, setSavedMessage] = useState("");
  const [previewHTML, setPreviewHTML] = useState("");

  useEffect(() => {
    const savedToken = getToken();
    if (!savedToken) {
      window.location.href = "/admin";
      return;
    }
    setToken(savedToken);
    void fetchRecords(savedToken);
  }, []);

  async function fetchRecords(savedToken: string) {
    setLoading(true);
    setError("");
    try {
      const result = await getHealthChecks({ data: { token: savedToken } });
      setRecords(result.records);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load saved health checks.");
    } finally {
      setLoading(false);
    }
  }

  function updateField<K extends keyof HealthCheckFormData>(
    key: K,
    value: HealthCheckFormData[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
    setSavedMessage("");
  }

  function updateInspectionItem(
    itemNumber: number,
    key: "status" | "notes",
    value: InspectionStatus | string,
  ) {
    setForm((current) => ({
      ...current,
      inspectionItems: current.inspectionItems.map((item) =>
        item.itemNumber === itemNumber ? { ...item, [key]: value } : item,
      ),
    }));
    setSavedMessage("");
  }

  function startNew() {
    setForm(createBlankHealthCheck());
    setRecordId(undefined);
    setError("");
    setSavedMessage("");
  }

  async function handleSave() {
    if (!token) return;
    if (!form.customerName.trim() || !form.registration.trim()) {
      setError("Enter the customer name and vehicle registration before saving.");
      return;
    }

    setSaving(true);
    setError("");
    setSavedMessage("");
    try {
      const result = await saveHealthCheck({
        data: { token, id: recordId, ...form },
      });
      setRecordId(result.id);
      setSavedMessage("Health check saved to records.");
      await fetchRecords(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save this health check.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(record: SavedHealthCheck) {
    if (!token) return;
    if (!confirm(`Delete the health check for ${record.customerName} (${record.registration})?`)) {
      return;
    }

    setDeletingRecordId(record._id);
    setError("");
    setSavedMessage("");
    try {
      await deleteHealthCheck({ data: { token, id: record._id } });
      setRecords((current) => current.filter((item) => item._id !== record._id));
      if (recordId === record._id) {
        startNew();
      }
      setSavedMessage("Health check record deleted.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete this health check.");
    } finally {
      setDeletingRecordId(null);
    }
  }

  function openRecord(record: SavedHealthCheck) {
    const recordForm: HealthCheckFormData = {
      customerName: record.customerName,
      registration: record.registration,
      makeModel: record.makeModel,
      mileage: record.mileage,
      motDue: record.motDue,
      serviceOperations: record.serviceOperations,
      inspectionItems: record.inspectionItems,
      tyrePressures: record.tyrePressures,
      tyreSizes: record.tyreSizes,
      additionalComments: record.additionalComments,
      bodywork: record.bodywork,
      technicianSignature: record.technicianSignature,
      date: record.date,
    };
    setForm(recordForm);
    setRecordId(record._id);
    setError("");
    setSavedMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function showPreview(formData = form) {
    setPreviewHTML(generateHealthCheckHTML(formData));
  }

  function printPDF() {
    if (!previewHTML) return;
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      setError("Allow pop-ups for this site to print or save a PDF.");
      return;
    }
    printWindow.document.open();
    printWindow.document.write(previewHTML);
    printWindow.document.close();
    printWindow.focus();
    window.setTimeout(() => printWindow.print(), 400);
  }

  const filteredRecords = records.filter((record) =>
    `${record.customerName} ${record.registration} ${record.makeModel}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-border bg-white px-6 py-4 shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-white">
              <Car className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-sm font-extrabold text-ink">Vehicle Service / Health Check</h1>
              <p className="text-xs text-ink-soft">Fill, print and keep customer vehicle records</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => (window.location.href = "/admin")}
              className="flex items-center gap-2 rounded-xl border border-border px-3 py-2 text-sm text-ink-soft hover:text-primary"
            >
              <ArrowLeft className="h-4 w-4" /> Admin
            </button>
            <button
              onClick={startNew}
              className="flex items-center gap-2 rounded-xl border border-border bg-white px-3 py-2 text-sm font-semibold text-ink"
            >
              <FilePlus2 className="h-4 w-4" /> New form
            </button>
            <button
              onClick={() => showPreview()}
              className="flex items-center gap-2 rounded-xl border border-primary px-3 py-2 text-sm font-semibold text-primary"
            >
              <Printer className="h-4 w-4" /> Print / Save PDF
            </button>
            <button
              onClick={() => void handleSave()}
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              <Save className="h-4 w-4" /> {saving ? "Saving…" : recordId ? "Update record" : "Save record"}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:px-6">
        <section className="min-w-0 space-y-6">
          {(error || savedMessage) && (
            <div
              role={error ? "alert" : "status"}
              className={`rounded-xl px-4 py-3 text-sm ${error ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}
            >
              {error || savedMessage}
            </div>
          )}

          <div className="rounded-2xl border border-border bg-white p-5 shadow-sm">
            <SectionHeading title="Customer & Vehicle" />
            <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              <TextField
                label="Customer"
                required
                value={form.customerName}
                onChange={(value) => updateField("customerName", value)}
              />
              <TextField
                label="Registration"
                required
                value={form.registration}
                onChange={(value) => updateField("registration", value)}
              />
              <TextField
                label="Make & Model"
                value={form.makeModel}
                onChange={(value) => updateField("makeModel", value)}
              />
              <TextField
                label="Mileage"
                value={form.mileage}
                onChange={(value) => updateField("mileage", value)}
              />
              <TextField
                label="MOT Due"
                value={form.motDue}
                onChange={(value) => updateField("motDue", value)}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-white p-5 shadow-sm">
            <SectionHeading title="Service Operations" />
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {SERVICE_OPERATIONS.map((operation) => (
                <label key={operation} className="flex items-center gap-3 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={form.serviceOperations.includes(operation)}
                    onChange={(event) =>
                      updateField(
                        "serviceOperations",
                        event.target.checked
                          ? [...form.serviceOperations, operation]
                          : form.serviceOperations.filter((item) => item !== operation),
                      )
                    }
                    className="h-4 w-4 rounded border-border accent-primary"
                  />
                  {operation}
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-white p-5 shadow-sm">
            <SectionHeading title="Inspection Items" />
            <p className="mt-1 text-xs text-ink-soft">
              Choose Pass, Advise or Fail for each inspected item and add notes where needed.
            </p>
            <div className="mt-4 space-y-6">
              {INSPECTION_SECTIONS.map((section) => (
                <div key={section.title}>
                  <h3 className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-bold uppercase text-ink">
                    {section.title}
                  </h3>
                  {section.title === "Tyre Inspection" && (
                    <p className="mt-2 text-xs text-ink-soft">
                      Pass: over 4mm · Advise: 2–4mm · Fail: under 2mm · Minimum legal tread depth:
                      1.6mm
                    </p>
                  )}
                  <div className="mt-2 space-y-2">
                    {form.inspectionItems
                      .filter((item) => (section.items as readonly string[]).includes(item.label))
                      .map((item) => (
                        <div
                          key={item.itemNumber}
                          className="grid items-center gap-2 rounded-xl border border-border p-3 sm:grid-cols-[36px_minmax(140px,1fr)_150px_minmax(130px,1fr)]"
                        >
                          <span className="text-xs font-semibold text-ink-soft">
                            {item.itemNumber}
                          </span>
                          <span className="text-sm font-medium text-ink">{item.label}</span>
                          <select
                            value={item.status}
                            aria-label={`${item.label} result`}
                            onChange={(event) =>
                              updateInspectionItem(
                                item.itemNumber,
                                "status",
                                event.target.value as InspectionStatus,
                              )
                            }
                            className="rounded-lg border border-border bg-white px-2 py-2 text-sm"
                          >
                            <option value="">Not checked</option>
                            <option value="pass">
                              {item.itemNumber >= 46 ? "Pass (>4mm)" : "Pass"}
                            </option>
                            <option value="advise">
                              {item.itemNumber >= 46 ? "Advise (2–4mm)" : "Advise"}
                            </option>
                            <option value="fail">
                              {item.itemNumber >= 46 ? "Fail (<2mm)" : "Fail"}
                            </option>
                          </select>
                          <input
                            value={item.notes}
                            onChange={(event) =>
                              updateInspectionItem(item.itemNumber, "notes", event.target.value)
                            }
                            placeholder="Notes"
                            aria-label={`${item.label} notes`}
                            className="min-w-0 rounded-lg border border-border px-3 py-2 text-sm"
                          />
                        </div>
                      ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 rounded-xl bg-slate-50 p-4 text-xs leading-5 text-ink-soft">
              <strong>Pass:</strong> No further action required.{" "}
              <strong>Advise:</strong> It could become more serious in the future; monitor and repair
              if necessary. <strong>Fail:</strong> It may affect the vehicle's safety; repair as
              soon as possible. Minimum legal tyre tread depth: 1.6mm.
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-white p-5 shadow-sm">
            <SectionHeading title="Tyres, Comments & Condition" />
            <div className="mt-4 grid gap-6 xl:grid-cols-2">
              <div>
                <h3 className="mb-3 text-sm font-semibold text-ink">Check / Adjust Pressures</h3>
                <div className="grid gap-3 sm:grid-cols-3">
                  <TextField
                    label="Front"
                    value={form.tyrePressures.front}
                    onChange={(value) =>
                      updateField("tyrePressures", { ...form.tyrePressures, front: value })
                    }
                  />
                  <TextField
                    label="Rear"
                    value={form.tyrePressures.rear}
                    onChange={(value) =>
                      updateField("tyrePressures", { ...form.tyrePressures, rear: value })
                    }
                  />
                  <TextField
                    label="Spare"
                    value={form.tyrePressures.spare}
                    onChange={(value) =>
                      updateField("tyrePressures", { ...form.tyrePressures, spare: value })
                    }
                  />
                </div>
                <h3 className="mb-3 mt-5 text-sm font-semibold text-ink">Tyre Sizes</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <TextField
                    label="Front"
                    value={form.tyreSizes.front}
                    onChange={(value) =>
                      updateField("tyreSizes", { ...form.tyreSizes, front: value })
                    }
                  />
                  <TextField
                    label="Rear"
                    value={form.tyreSizes.rear}
                    onChange={(value) =>
                      updateField("tyreSizes", { ...form.tyreSizes, rear: value })
                    }
                  />
                </div>
              </div>
              <div>
                <TextAreaField
                  label="Additional Comments"
                  value={form.additionalComments}
                  onChange={(value) => updateField("additionalComments", value)}
                  rows={5}
                />
              </div>
            </div>

            <h3 className="mb-2 mt-6 text-sm font-semibold text-ink">
              Bodywork / Exterior Condition
            </h3>
            <p className="mb-3 text-xs text-ink-soft">
              Damage key: S = Scratch | D = Dent | R = Rust | C = Chipped
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              <TextField
                label="Front / Bumper"
                value={form.bodywork.frontBumper}
                onChange={(value) =>
                  updateField("bodywork", { ...form.bodywork, frontBumper: value })
                }
              />
              <TextField
                label="Nearside (LH)"
                value={form.bodywork.nearside}
                onChange={(value) => updateField("bodywork", { ...form.bodywork, nearside: value })}
              />
              <TextField
                label="Offside (RH)"
                value={form.bodywork.offside}
                onChange={(value) => updateField("bodywork", { ...form.bodywork, offside: value })}
              />
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <TextField
                label="Technician's Signature"
                value={form.technicianSignature}
                onChange={(value) => updateField("technicianSignature", value)}
              />
              <TextField
                label="Date"
                type="date"
                value={form.date}
                onChange={(value) => updateField("date", value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-3">
            <button
              onClick={() => showPreview()}
              className="flex items-center gap-2 rounded-xl border border-primary bg-white px-4 py-2.5 text-sm font-semibold text-primary"
            >
              <Printer className="h-4 w-4" /> Print / Save PDF
            </button>
            <button
              onClick={() => void handleSave()}
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              <Save className="h-4 w-4" /> {saving ? "Saving…" : "Save to records"}
            </button>
          </div>
        </section>

        <aside className="h-fit rounded-2xl border border-border bg-white p-5 shadow-sm lg:sticky lg:top-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-extrabold text-ink">Saved Records</h2>
            <button
              onClick={() => token && void fetchRecords(token)}
              className="text-xs font-semibold text-primary hover:underline"
            >
              Refresh
            </button>
          </div>
          <label className="relative mt-4 block">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search customer or reg"
              className="w-full rounded-xl border border-border py-2 pl-9 pr-3 text-sm"
            />
          </label>
          <div className="mt-4 space-y-3">
            {loading && <p className="text-sm text-ink-soft">Loading records…</p>}
            {!loading && filteredRecords.length === 0 && (
              <p className="py-5 text-center text-sm text-ink-soft">No saved health checks.</p>
            )}
            {filteredRecords.map((record) => (
              <article
                key={record._id}
                className={`rounded-xl border p-3 ${recordId === record._id ? "border-primary bg-primary/5" : "border-border"}`}
              >
                <div className="font-semibold text-ink">{record.customerName || "Unnamed customer"}</div>
                <div className="mt-1 text-sm text-ink-soft">
                  {record.registration} · {record.makeModel || "Vehicle"}
                </div>
                <div className="mt-1 text-xs text-ink-soft">{formatDate(record.date)}</div>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => openRecord(record)}
                    className="flex-1 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-ink"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => showPreview(record)}
                    aria-label={`Print health check for ${record.registration}`}
                    className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-primary"
                  >
                    <Printer className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => void handleDelete(record)}
                    disabled={deletingRecordId === record._id}
                    aria-label={`Delete health check for ${record.registration}`}
                    className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </aside>
      </main>

      {previewHTML && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Health check preview"
        >
          <div className="flex h-full max-h-[95vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
              <div>
                <h2 className="font-bold text-ink">Customer Copy Preview</h2>
                <p className="text-xs text-ink-soft">
                  Choose “Save as PDF” in the print dialog to download a PDF copy.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={printPDF}
                  className="flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-white"
                >
                  <Download className="h-4 w-4" /> Print / Save PDF
                </button>
                <button
                  onClick={() => setPreviewHTML("")}
                  aria-label="Close preview"
                  className="rounded-lg border border-border p-2 text-ink-soft"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <iframe title="Printable vehicle health check" srcDoc={previewHTML} className="h-full w-full" />
          </div>
        </div>
      )}
    </div>
  );
}

function SectionHeading({ title }: { title: string }) {
  return <h2 className="text-base font-extrabold text-ink">{title}</h2>;
}

function TextField({
  label,
  value,
  onChange,
  type = "text",
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-soft">
        {label}{required ? " *" : ""}
      </span>
      <input
        type={type}
        required={required}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-primary"
      />
    </label>
  );
}

function TextAreaField({
  label,
  value,
  onChange,
  rows = 4,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-soft">
        {label}
      </span>
      <textarea
        value={value}
        rows={rows}
        onChange={(event) => onChange(event.target.value)}
        className="w-full resize-y rounded-xl border border-border px-3 py-2.5 text-sm outline-none focus:border-primary"
      />
    </label>
  );
}
