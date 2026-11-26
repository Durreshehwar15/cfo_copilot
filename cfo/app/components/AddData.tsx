import { useActionMutation } from "@agent-native/core/client/hooks";
import { useRef, useState } from "react";

const localToday = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);

const field = { borderRadius: 999, padding: "6px 12px" } as const;

export function AddData() {
  const add = useActionMutation("add-transaction");
  const importCsv = useActionMutation("import-transactions-csv");
  const fileRef = useRef<HTMLInputElement>(null);

  const [date, setDate] = useState(localToday());
  const [description, setDescription] = useState("");
  const [direction, setDirection] = useState<"out" | "in">("out");
  const [amount, setAmount] = useState("");
  const [client, setClient] = useState("");

  const n = Number(amount);
  const canAdd =
    description.trim() !== "" &&
    Number.isFinite(n) &&
    n > 0 &&
    !add.isPending;

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canAdd) return;

    add.mutate(
      {
        date,
        description: description.trim(),
        amount: direction === "out" ? -n : n,
        client: client.trim() || undefined,
      },
      {
        onSuccess: () => {
          setDescription("");
          setAmount("");
          setClient("");
        },
      },
    );
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      importCsv.mutate({ csv: await file.text() });
    } catch {
      // The mutation error is displayed below.
    }

    e.target.value = "";
  }

  const r = importCsv.data;

  return (
    <section className="nt-card">
      <span className="nt-ribbon">Add data</span>

      <form
        onSubmit={submit}
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 8,
          alignItems: "center",
        }}
      >
        <input
          className="nt-select"
          style={field}
          type="date"
          aria-label="Date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
        />

        <input
          className="nt-select"
          style={{ ...field, flex: "1 1 180px" }}
          aria-label="Description"
          placeholder="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />

        <select
          className="nt-select"
          style={field}
          aria-label="Money in or out"
          value={direction}
          onChange={(e) => setDirection(e.target.value as "in" | "out")}
        >
          <option value="out">Money out</option>
          <option value="in">Money in</option>
        </select>

        <input
          className="nt-select"
          style={{ ...field, width: 110 }}
          type="number"
          min="0"
          step="1"
          aria-label="Amount in dollars"
          placeholder="Amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
        />

        <input
          className="nt-select"
          style={{ ...field, width: 150 }}
          aria-label="Client (optional)"
          placeholder="Client (optional)"
          value={client}
          onChange={(e) => setClient(e.target.value)}
        />

        <button
          type="submit"
          className="nt-btn nt-btn-solid"
          disabled={!canAdd}
        >
          {add.isPending ? "Adding..." : "Add"}
        </button>
      </form>

      {add.error && (
        <p className="nt-out" role="alert" style={{ fontSize: 14 }}>
          {(add.error as Error).message}
        </p>
      )}

      {add.data && (
        <p role="status" style={{ fontSize: 14 }}>
          Transaction added successfully.
        </p>
      )}

      <div
        style={{
          marginTop: 14,
          display: "flex",
          alignItems: "center",
          gap: 10,
          flexWrap: "wrap",
        }}
      >
        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv"
          hidden
          onChange={onFile}
        />

        <button
          type="button"
          className="nt-btn"
          disabled={importCsv.isPending}
          onClick={() => fileRef.current?.click()}
        >
          {importCsv.isPending ? "Importing..." : "Import CSV"}
        </button>

        <span style={{ fontSize: 13, opacity: 0.7 }}>
          Header row with date, description and amount (or debit/credit).
          Dates as YYYY-MM-DD or day-first DD/MM/YYYY. Cents are rounded.
        </span>
      </div>

      {importCsv.error && (
        <p className="nt-out" role="alert" style={{ fontSize: 14 }}>
          {(importCsv.error as Error).message}
        </p>
      )}

      {r && (
        <div role="status" style={{ fontSize: 14, marginTop: 8 }}>
          <p>
            Imported <b>{r.added}</b> - skipped {r.duplicates} existing
            duplicates - {r.badRows} bad rows.
          </p>

          {r.errors.length > 0 && (
            <ul style={{ margin: "6px 0 0", paddingLeft: 20 }}>
              {r.errors.map((message: string, index: number) => (
                <li key={`${index}-${message}`}>{message}</li>
              ))}

              {r.badRows > r.errors.length && (
                <li>
                  ...and {r.badRows - r.errors.length} more errors.
                </li>
              )}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
