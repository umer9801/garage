export const SERVICE_OPERATIONS = [
  "Engine oil & filter",
  "Air filter",
  "Fuel filter",
  "Pollen / cabin filter",
  "Spark / glow plugs",
  "Brake fluid replacement",
  "Timing belt",
  "Transmission oil & filter",
  "Reset service indicator",
  "Update service book / DSR",
  "EOBD health check",
  "Fuel / oil additive",
] as const;

export const INSPECTION_SECTIONS = [
  {
    title: "Lighting / Exterior",
    items: [
      "Lighting / lenses",
      "Headlamp alignment",
      "Brake lights",
      "Windscreen condition",
      "Windscreen washers",
      "Wiper blades",
      "Door mirrors",
      "Number plates",
      "Fuel cap",
      "Doors open / close",
    ],
  },
  {
    title: "Under Bonnet",
    items: [
      "Visual inspection",
      "Brake fluid condition",
      "Coolant condition",
      "Auxiliary drive belts",
    ],
  },
  {
    title: "Inside Vehicle",
    items: [
      "Seat belts",
      "Hand / foot controls",
      "Horn / hazards",
      "Dash warning lights",
      "Other electrical equipment",
    ],
  },
  {
    title: "Vehicle Raised",
    items: [
      "Steering joints",
      "Suspension joints",
      "Drive shaft gaiters",
      "Front shock absorbers",
      "Front coil springs",
      "Front wheel bearings",
      "Rear shock absorbers",
      "Rear coil springs",
      "Rear wheel bearings",
      "Under trays / shields",
      "Chassis corrosion",
      "Exhaust condition",
      "Fluid / oil leaks",
      "Brake hoses",
      "Brake pipes",
      "Fuel pipes / tank",
    ],
  },
  {
    title: "Brakes Inspection",
    items: [
      "Front brake pads",
      "Front brake discs",
      "Front brake calipers",
      "Rear brake pads",
      "Rear brake discs",
      "Rear brake calipers",
      "Rear brake shoes",
      "Rear brake drums",
      "Rear wheel cylinders",
      "Brake cables",
    ],
  },
  {
    title: "Tyre Inspection",
    items: [
      "LH front tyre",
      "RH front tyre",
      "LH rear tyre",
      "RH rear tyre",
      "Spare tyre",
    ],
  },
] as const;

export type InspectionStatus = "" | "pass" | "advise" | "fail";

export type HealthCheckItem = {
  itemNumber: number;
  label: string;
  status: InspectionStatus;
  notes: string;
};

export type HealthCheckFormData = {
  customerName: string;
  registration: string;
  makeModel: string;
  mileage: string;
  motDue: string;
  serviceOperations: string[];
  inspectionItems: HealthCheckItem[];
  tyrePressures: {
    front: string;
    rear: string;
    spare: string;
  };
  tyreSizes: {
    front: string;
    rear: string;
  };
  additionalComments: string;
  bodywork: {
    frontBumper: string;
    nearside: string;
    offside: string;
  };
  technicianSignature: string;
  date: string;
};

export type SavedHealthCheck = HealthCheckFormData & {
  _id: string;
  createdAt: string;
  updatedAt: string;
};

export function createBlankHealthCheck(): HealthCheckFormData {
  return {
    customerName: "",
    registration: "",
    makeModel: "",
    mileage: "",
    motDue: "",
    serviceOperations: [],
    inspectionItems: INSPECTION_SECTIONS.flatMap((section) =>
      section.items.map((label, index) => {
        const itemNumber =
          INSPECTION_SECTIONS.slice(0, INSPECTION_SECTIONS.indexOf(section)).reduce(
            (total, previous) => total + previous.items.length,
            0,
          ) +
          index +
          1;
        return { itemNumber, label, status: "" as const, notes: "" };
      }),
    ),
    tyrePressures: { front: "", rear: "", spare: "" },
    tyreSizes: { front: "", rear: "" },
    additionalComments: "",
    bodywork: { frontBumper: "", nearside: "", offside: "" },
    technicianSignature: "",
    date: new Date().toISOString().slice(0, 10),
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function display(value: string): string {
  return escapeHtml(value.trim() || "—");
}

export function generateHealthCheckHTML(form: HealthCheckFormData): string {
  const inspectionSections = INSPECTION_SECTIONS.map((section) => {
    const firstItemNumber =
      INSPECTION_SECTIONS.slice(0, INSPECTION_SECTIONS.indexOf(section)).reduce(
        (total, previous) => total + previous.items.length,
        0,
      ) + 1;
    const rows = section.items
      .map((label, index) => {
        const item = form.inspectionItems[firstItemNumber + index - 1];
        const status =
          item?.status && firstItemNumber + index - 1 >= 46
            ? {
                pass: "PASS (>4MM)",
                advise: "ADVISE (2-4MM)",
                fail: "FAIL (<2MM)",
                "": "—",
              }[item.status]
            : item?.status
              ? item.status.toUpperCase()
              : "—";
        return `<tr>
          <td class="number">${firstItemNumber + index}</td>
          <td>${escapeHtml(label)}</td>
          <td class="status ${item?.status || ""}">${status}</td>
          <td>${display(item?.notes || "")}</td>
        </tr>`;
      })
      .join("");
    return `<tbody class="section"><tr><th colspan="4">${escapeHtml(section.title)}</th></tr>${rows}</tbody>`;
  }).join("");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Vehicle Service / Health Check - ${display(form.registration)}</title>
  <style>
    * { box-sizing: border-box; }
    @page { size: A4; margin: 9mm; }
    body { font: 9px Arial, sans-serif; color: #1f2937; margin: 0; }
    h1 { margin: 8px 0 6px; font-size: 16px; }
    h2 { margin: 8px 0 0; padding: 4px; background: #e2e8f0; font-size: 11px; }
    .company { border: 1px solid #334155; padding: 5px; line-height: 1.35; font-size: 10px; }
    .company strong { font-size: 12px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 5px; }
    th, td { border: 1px solid #334155; padding: 2px 4px; text-align: left; }
    thead th { background: #e2e8f0; }
    .vehicle td { height: 23px; }
    .vehicle .label { font-weight: bold; background: #e2e8f0; }
    .operations { display: grid; grid-template-columns: repeat(3, 1fr); padding: 4px; border: 1px solid #334155; gap: 4px; }
    .operations ul { list-style: none; padding: 0; margin: 0; }
    .operations li { margin: 0 0 3px; text-transform: uppercase; }
    .checkbox { display: inline-block; width: 12px; height: 12px; border: 1px solid #334155; margin-right: 5px; vertical-align: middle; text-align: center; line-height: 11px; }
    .inspection { table-layout: fixed; }
    .inspection th { background: #e2e8f0; }
    .inspection td { height: 15px; }
    .inspection .number { width: 6%; text-align: center; }
    .inspection .status { width: 14%; text-align: center; }
    .inspection td:last-child, .inspection th:last-child { width: 27%; }
    .inspection .section th { background: #f1f5f9; }
    .pass { color: #166534; font-weight: bold; }
    .advise { color: #a16207; font-weight: bold; }
    .fail { color: #b91c1c; font-weight: bold; }
    .measurements { display: grid; grid-template-columns: repeat(3, 1fr); border: 1px solid #334155; }
    .measurements div { padding: 4px; border-right: 1px solid #334155; }
    .measurements div:last-child { border: 0; }
    .measurements strong { display: block; margin-bottom: 4px; }
    .notes-grid { display: grid; grid-template-columns: 2fr 1fr; min-height: 70px; }
    .notes-grid > div { border: 1px solid #334155; padding: 5px; white-space: pre-wrap; overflow-wrap: anywhere; }
    .notes-grid strong { display: block; margin-bottom: 4px; }
    .bodywork div { margin: 5px 0; }
    .signature-row { display: grid; grid-template-columns: 2fr 1fr; margin-top: 7px; }
    .signature-row div { border: 1px solid #334155; padding: 6px; min-height: 28px; }
    .key { margin: 5px 0; line-height: 1.3; }
    @media print { tr, .notes-grid, .signature-row { break-inside: avoid; } }
  </style>
</head>
<body>
  <div class="company"><strong>Sleek automotive ltd</strong><br>
    Unit 7, Walkden Business Park, Little Hulton<br>M38 9AL - Tel: 0161 7063645
  </div>
  <h1>VEHICLE SERVICE / HEALTH CHECK</h1>
  <table class="vehicle">
    <tr>${["CUSTOMER", "REG", "MAKE & MODEL", "MILEAGE", "MOT DUE"].map((label) => `<td class="label">${label}</td>`).join("")}</tr>
    <tr>${[form.customerName, form.registration, form.makeModel, form.mileage, form.motDue].map((value) => `<td>${display(value)}</td>`).join("")}</tr>
  </table>
  <h2>SERVICE OPERATIONS</h2>
  <div class="operations">
    <ul>${SERVICE_OPERATIONS.slice(0, 4).map((operation) => `<li><span class="checkbox">${form.serviceOperations.includes(operation) ? "&#10003;" : ""}</span>${escapeHtml(operation)}</li>`).join("")}</ul>
    <ul>${SERVICE_OPERATIONS.slice(4, 8).map((operation) => `<li><span class="checkbox">${form.serviceOperations.includes(operation) ? "&#10003;" : ""}</span>${escapeHtml(operation)}</li>`).join("")}</ul>
    <ul>${SERVICE_OPERATIONS.slice(8).map((operation) => `<li><span class="checkbox">${form.serviceOperations.includes(operation) ? "&#10003;" : ""}</span>${escapeHtml(operation)}</li>`).join("")}</ul>
  </div>
  <table class="inspection">
    <thead><tr><th colspan="2">INSPECTION ITEM</th><th>RESULT</th><th>NOTES</th></tr></thead>
    ${inspectionSections}
  </table>
  <div class="measurements">
    <div><strong>TYRE PRESSURES</strong>Front: ${display(form.tyrePressures.front)} &nbsp; Rear: ${display(form.tyrePressures.rear)} &nbsp; Spare: ${display(form.tyrePressures.spare)}</div>
    <div><strong>TYRE SIZES</strong>Front: ${display(form.tyreSizes.front)} &nbsp; Rear: ${display(form.tyreSizes.rear)}</div>
    <div><strong>TREAD DEPTH</strong>&gt;4mm / 2-4mm / &lt;2mm<br>Minimum legal tread depth 1.6mm</div>
  </div>
  <p class="key"><strong>PASS:</strong> No further action required<br>
    <strong>ADVISE:</strong> It could become more serious in the future / Monitor and repair if necessary<br>
    <strong>FAIL:</strong> It may affect the vehicle's safety / Repair as soon as possible</p>
  <div class="notes-grid">
    <div><strong>ADDITIONAL COMMENTS</strong>${display(form.additionalComments)}</div>
    <div class="bodywork"><strong>BODYWORK / EXTERIOR CONDITION</strong>
      Damage Key: S = Scratch | D = Dent | R = Rust | C = Chipped
      <div><strong>Front / Bumper:</strong>${display(form.bodywork.frontBumper)}</div>
      <div><strong>Nearside (LH):</strong>${display(form.bodywork.nearside)}</div>
      <div><strong>Offside (RH):</strong>${display(form.bodywork.offside)}</div>
    </div>
  </div>
  <div class="signature-row">
    <div><strong>TECHNICIAN'S SIGNATURE:</strong> ${display(form.technicianSignature)}</div>
    <div><strong>DATE:</strong> ${display(form.date)}</div>
  </div>
</body>
</html>`;
}
