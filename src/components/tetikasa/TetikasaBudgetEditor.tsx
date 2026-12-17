import {formatBudgetAmount,formatBudgetQuantity} from '../../utils/tetikasaBudget'
import { useEffect, useMemo, useState } from "react";
import { QUANTITY_SCALE, PRICE_SCALE, isDecimalWithin, decimalToScaled, calculateLineTotal, formatBudgetTotal as formatMGA } from "../../utils/tetikasaBudget.ts";

import { Banknote, ChevronDown, Pencil, Plus, Trash2 } from "lucide-react";

import { ApiError } from "../../api/apiClient";
import { useLanguage } from "../../hooks/useLanguage";
import { getTetikasa, updateTetikasaBudget } from "../../api/tetikasa";

import type {
  TetikasaBudgetPayload,
  TetikasaDetail,
} from "../../types/tetikasa";

type Props = {
  id: string;
  item: TetikasaDetail;
  enabled: boolean;
  presentation?: "cards" | "table";
  onDirtyChange?: (dirty: boolean) => void
  onUpdated: (item: TetikasaDetail) => void;
};

type BudgetRow = TetikasaBudgetPayload & { key: string };

type FieldErrors = Partial<
  Record<"designation" | "quantite" | "prix_unitaire_estime", string>
>;

const MAX_DESIGNATION_LENGTH = 100000;




function toPayload(rows: BudgetRow[]): TetikasaBudgetPayload[] {
  return rows.map((row, index) => ({
    ...(row.id ? { id: row.id } : {}),
    designation: row.designation.trim(),
    quantite: row.quantite.trim(),
    prix_unitaire_estime: row.prix_unitaire_estime.trim(),
    ordre: index + 1,
  }));
}

export function TetikasaBudgetEditor({ id, item, enabled, onUpdated, onDirtyChange, presentation="cards" }: Props) {
  const { t } = useLanguage();

  const [rows, setRows] = useState<BudgetRow[]>([]);
  const [initialRows, setInitialRows] = useState<TetikasaBudgetPayload[]>([]);

  const [openKey, setOpenKey] = useState<string | null>(null);

  const [errors, setErrors] = useState<Record<string, FieldErrors>>({});

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  const budgetSignature = JSON.stringify(item.budget);

  useEffect(() => {
    const nextRows = [...item.budget]
      .sort((left, right) => left.ordre - right.ordre)
      .map((line) => ({
        ...line,
        key: line.id,
      }));

    setRows(nextRows);
    setInitialRows(toPayload(nextRows));
    setOpenKey(null);
    setErrors({});
    setError("");
  }, [budgetSignature]);

  const payload = useMemo(() => toPayload(rows), [rows]);

  const dirty = JSON.stringify(payload) !== JSON.stringify(initialRows);
  useEffect(() => { onDirtyChange?.(dirty) }, [dirty, onDirtyChange]);

  const lineTotals = useMemo(
    () =>
      rows.map((row) =>
        calculateLineTotal(row.quantite, row.prix_unitaire_estime),
      ),
    [rows],
  );

  const total = useMemo(
    () =>
      lineTotals.reduce<bigint | null>(
        (sum, lineTotal) =>
          sum === null || lineTotal === null ? null : sum + lineTotal,
        0n,
      ),
    [lineTotals],
  );

  const updateRow = <Field extends keyof Omit<BudgetRow, "key" | "ordre">>(
    key: string,
    field: Field,
    value: BudgetRow[Field],
  ) => {
    setRows((current) =>
      current.map((row) =>
        row.key === key ? { ...row, [field]: value } : row,
      ),
    );

    setErrors((current) => ({
      ...current,
      [key]: {
        ...current[key],
        [field]: undefined,
      },
    }));

    setError("");
    setSuccess("");
  };

  const addBudgetLine = () => {
    const key = `new-${Date.now()}`;

    setRows((current) => [
      ...current,
      {
        key,
        designation: "",
        quantite: "",
        prix_unitaire_estime: "",
        ordre: current.length + 1,
      },
    ]);

    setOpenKey(key);
    setError("");
    setSuccess("");
  };

  const removeBudgetLine = (row: BudgetRow) => {
    if (!window.confirm(t("tetikasa.budgetDeleteConfirm"))) {
      return;
    }

    setRows((current) =>
      current.filter((currentRow) => currentRow.key !== row.key),
    );

    setErrors((current) => {
      const { [row.key]: _removed, ...remaining } = current;
      return remaining;
    });

    if (openKey === row.key) setOpenKey(null);

    setError("");
    setSuccess("");
  };

  const validate = (): Record<string, FieldErrors> => {
    const nextErrors: Record<string, FieldErrors> = {};

    payload.forEach((line, index) => {
      const lineErrors: FieldErrors = {};

      if (!line.designation) {
        lineErrors.designation = t("tetikasa.designationRequired");
      } else if (line.designation.length > MAX_DESIGNATION_LENGTH) {
        lineErrors.designation = t("tetikasa.designationTooLong");
      }

      if (!line.quantite) {
        lineErrors.quantite = t("tetikasa.quantityRequired");
      } else if (!isDecimalWithin(line.quantite, 12, QUANTITY_SCALE, true)) {
        lineErrors.quantite = t("tetikasa.quantityInvalid");
      }

      if (!line.prix_unitaire_estime) {
        lineErrors.prix_unitaire_estime = t("tetikasa.unitPriceRequired");
      } else if (
        !isDecimalWithin(line.prix_unitaire_estime, 18, PRICE_SCALE, false)
      ) {
        lineErrors.prix_unitaire_estime = t("tetikasa.unitPriceInvalid");
      }

      if (Object.keys(lineErrors).length) {
        nextErrors[rows[index].key] = lineErrors;
      }
    });

    return nextErrors;
  };

  const save = async () => {
    const nextErrors = validate();
    setErrors(nextErrors);

    const firstInvalidKey = Object.keys(nextErrors)[0];

    if (firstInvalidKey) {
      setOpenKey(firstInvalidKey);
      setError(t("tetikasa.validationError"));
      return;
    }

    if (!dirty || saving) return;

    if (!window.confirm(t("tetikasa.replaceConfirm"))) {
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await updateTetikasaBudget(id, item.revision, payload);

      const response = await getTetikasa(id);

      if (!response.data) {
        throw new Error(t("tetikasa.budgetReloadMissing"));
      }

      onUpdated(response.data);
      setSuccess(t("tetikasa.budgetSaved"));
    } catch (reason: unknown) {
      console.error(reason);

      setError(
        reason instanceof ApiError && reason.status === 409
          ? t("tetikasa.conflict")
          : t("tetikasa.apiError"),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="tetikasa-form-section tetikasa-collection-editor tetikasa-budget-editor">
      <header className="tetikasa-actions-editor-head">
        <div>
          <h2>
            <Banknote size={20} />
            {t("tetikasa.budget")} <span>{rows.length}</span>
          </h2>

          <p className="tetikasa-editor-note">{t("tetikasa.orderedItems")}</p>
        </div>

        {enabled && (
          <button
            type="button"
            className="tetikasa-add-action"
            onClick={addBudgetLine}
            disabled={saving}
          >
            <Plus size={18} aria-hidden="true" />
            {t("tetikasa.addBudget")}
          </button>
        )}
      </header>

      {presentation!=="table"&&<div className="tetikasa-budget-editor-total" aria-live="polite">
        <span>{t("tetikasa.currentTotal")}</span>
        <strong>{formatMGA(total)}</strong>
      </div>}

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {success && (
        <p className="tetikasa-confirmation" role="status">
          {success}
        </p>
      )}

      {presentation==="table"&&<div className="tet-draft-budget-table"><table><thead><tr>{[t("tetikasa.designation"),t("tetikasa.quantity"),t("tetikasa.unitPrice"),t("tetikasa.subtotal"),t("tonona.actions")].map((label,i)=><th key={i}>{label}</th>)}</tr></thead><tbody>{rows.map((row,index)=><tr key={row.key}><td>{row.designation||t("tetikasa.newBudgetLine")}</td><td>{formatBudgetQuantity(row.quantite)}</td><td className="amount">{formatBudgetAmount(row.prix_unitaire_estime,item.devise)}</td><td className="amount">{formatMGA(lineTotals[index],item.devise)}</td><td>{enabled&&<div className="tet-draft-row-actions"><button type="button" disabled={saving} aria-expanded={openKey===row.key} onClick={()=>setOpenKey(openKey===row.key?null:row.key)}><Pencil size={14} aria-hidden="true"/>{t("tetikasa.editItem")}</button><button type="button" disabled={saving} onClick={()=>removeBudgetLine(row)}><Trash2 size={14} aria-hidden="true"/>{t("tetikasa.removeItem")}</button></div>}</td></tr>)}</tbody><tfoot><tr><th colSpan={3}>{t("tetikasa.currentTotal")}</th><td className="amount">{formatMGA(total,item.devise)}</td><td/></tr></tfoot></table></div>}
      {rows.length > 0 ? (
        <div className="tetikasa-action-editor-list">
          {rows.map((row, index) => {
            const expanded = openKey === row.key;

            const changed =
              JSON.stringify(payload[index]) !==
              JSON.stringify(initialRows[index]);

            const rowErrors = errors[row.key];
            const lineTotal = lineTotals[index];

            return (
              <article
                key={row.key}
                hidden={presentation==="table"&&!expanded}
                className={`tetikasa-action-editor-row${
                  expanded ? " is-open" : ""
                }${changed ? " is-changed" : ""}`}
              >
                <button
                  type="button"
                  className="tetikasa-action-summary"
                  onClick={() => setOpenKey(expanded ? null : row.key)}
                  aria-expanded={expanded}
                >
                  <span className="tetikasa-action-number">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <span className="tetikasa-action-summary-text">
                    <strong>
                      {row.designation || t("tetikasa.newBudgetLine")}
                    </strong>

                    <small>
                      {row.quantite && row.prix_unitaire_estime
                        ? `${presentation==="table"?formatBudgetQuantity(row.quantite):row.quantite} × ${formatMGA(
                            decimalToScaled(
                              row.prix_unitaire_estime,
                              PRICE_SCALE,
                            ) === null
                              ? null
                              : decimalToScaled(
                                  row.prix_unitaire_estime,
                                  PRICE_SCALE,
                                )! *
                                  10n ** BigInt(QUANTITY_SCALE),
                          )}`
                        : t("tetikasa.amountsNotProvided")}
                    </small>
                  </span>

                  {changed && (
                    <span className="tetikasa-action-change">
                      {t("tetikasa.modified")}
                    </span>
                  )}

                  <ChevronDown
                    className="tetikasa-action-chevron"
                    size={18}
                    aria-hidden="true"
                  />
                </button>

                {enabled && (
                  <div className="tetikasa-action-summary-actions">
                    <button
                      type="button"
                      onClick={() => setOpenKey(row.key)}
                      disabled={saving}
                    >
                      <Pencil size={16} aria-hidden="true" />
                      {t("tetikasa.editItem")}
                    </button>

                    <button
                      type="button"
                      className="tetikasa-action-remove"
                      onClick={() => removeBudgetLine(row)}
                      disabled={saving}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                      {t("tetikasa.removeItem")}
                    </button>
                  </div>
                )}

                {expanded && (
                  <div className="tetikasa-action-editor-content">
                    <label>
                      {t("tetikasa.designation")} *
                      <input
                        value={row.designation}
                        maxLength={MAX_DESIGNATION_LENGTH}
                        aria-invalid={Boolean(rowErrors?.designation)}
                        disabled={!enabled || saving}
                        onChange={(event) =>
                          updateRow(row.key, "designation", event.target.value)
                        }
                      />
                      {rowErrors?.designation && (
                        <small className="tetikasa-field-error">
                          {rowErrors.designation}
                        </small>
                      )}
                    </label>

                    <div className="tetikasa-budget-fields">
                      <label>
                        {t("tetikasa.quantity")} *
                        <input
                          inputMode="decimal"
                          value={row.quantite}
                          aria-invalid={Boolean(rowErrors?.quantite)}
                          disabled={!enabled || saving}
                          onChange={(event) =>
                            updateRow(row.key, "quantite", event.target.value)
                          }
                        />
                        {rowErrors?.quantite && (
                          <small className="tetikasa-field-error">
                            {rowErrors.quantite}
                          </small>
                        )}
                      </label>

                      <label>
                        {t("tetikasa.unitPrice")} ({presentation==="table"?item.devise:"Ar"}) *
                        <input
                          inputMode="decimal"
                          value={row.prix_unitaire_estime}
                          aria-invalid={Boolean(
                            rowErrors?.prix_unitaire_estime,
                          )}
                          disabled={!enabled || saving}
                          onChange={(event) =>
                            updateRow(
                              row.key,
                              "prix_unitaire_estime",
                              event.target.value,
                            )
                          }
                        />
                        {rowErrors?.prix_unitaire_estime && (
                          <small className="tetikasa-field-error">
                            {rowErrors.prix_unitaire_estime}
                          </small>
                        )}
                      </label>
                    </div>

                    <p className="tetikasa-budget-line-total">
                      <span>{t("tetikasa.subtotal")}</span>
                      <strong>{formatMGA(lineTotal)}</strong>
                    </p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <p className="tetikasa-empty">{t("tetikasa.noBudgetDefined")}</p>
      )}

      {enabled && (
        <footer className="tetikasa-actions-editor-footer">
          <span>
            {dirty ? t("tetikasa.localChanges") : t("tetikasa.noChanges")}
          </span>

          <button
            type="button"
            className="primary"
            disabled={!dirty || saving}
            onClick={() => void save()}
          >
            {saving ? t("tetikasa.saving") : t("tetikasa.saveBudget")}
          </button>
        </footer>
      )}
    </section>
  );
}
