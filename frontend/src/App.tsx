import { lazy, Suspense, useEffect, useState } from "react";
import { Copy, Download, Menu, Moon, Pause, Sun, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { MessageViewer } from "./components/MessageViewer";
import { Button } from "./components/ui/button";
import { Card } from "./components/ui/card";
import { Switch } from "./components/ui/switch";
import { CheckPage } from "./pages/CheckPage";
import { SceneHost } from "./components/SceneHost";
import "./i18n";
import type { Language } from "./i18n/resources";

const MetricChart = lazy(() =>
  import("./components/MetricChart").then((module) => ({ default: module.MetricChart })),
);
const ChainView = lazy(() =>
  import("./components/ChainView").then((module) => ({ default: module.ChainView })),
);
const EvaluationPage = lazy(() => import("./pages/EvaluationPage").then((module) => ({ default: module.EvaluationPage })));
const HowItWorksPage = lazy(() => import("./pages/HowItWorksPage").then((module) => ({ default: module.HowItWorksPage })));
const LimitsAndPrivacyPage = lazy(() => import("./pages/LimitsAndPrivacyPage").then((module) => ({ default: module.LimitsAndPrivacyPage })));
const LostMoneyPage = lazy(() => import("./pages/LostMoneyPage").then((module) => ({ default: module.LostMoneyPage })));

type Page = "check" | "how" | "eval" | "limits" | "lost";
type ChainItem = { status: "WARNING SIGNS" | "USER-CHECK NEEDED" | "UNKNOWN" | "MISMATCH"; findings: string[] };
type Result = {
  language: string;
  entities: { value: string; type: string; start: number; end: number; confidence_note: string }[];
  findings: { id: string; severity: string; chain_link: string; title: string; explanation_en: string; explanation_hi: string; what_to_check: string; evidence: { start: number; end: number }[] }[];
  chain: Record<string, ChainItem>;
  overall_level: string;
  points_breakdown: { rule: string; points: number; severity: string }[];
  disclaimers: string[];
  official_checks: { title: string; url: string; verified_on?: string }[];
  ml_signal: string;
};
type RuleInfo = { id: string; title: string; severity: string; chain_link: string; status: string };
type EvalMetric = {
  precision: number;
  recall: number;
  f1: number;
  false_positive_rate: number;
  confusion_matrix: {
    true_negative: number;
    false_positive: number;
    false_negative: number;
    true_positive: number;
  };
};
type OperatingPoint = {
  positive_definition: string;
  synthetic_grouped_oof: Record<string, EvalMetric>;
  handwritten_seen_dev: Record<string, EvalMetric>;
};
type BenignFalsePositive = {
  dataset: string;
  system: string;
  id: string;
  language: string;
  text: string;
  predicted_level: string;
};
type EvalReport = {
  status?: string;
  warning?: string;
  git_commit?: string;
  data_provenance?: string;
  training_data?: {
    records: number;
    template_id_group_count: number;
    group_kfold_splits: number;
    group_field: string;
    split_strategy: string;
    handwritten_used_for_model_training_or_calibration: boolean;
    handwritten_seen_dev: boolean;
    handwritten_used_for_rule_development: boolean;
  };
  operating_points?: Record<string, OperatingPoint>;
  blind_report?: {
    record_count: number;
    operating_points: Record<string, {
      positive_definition: string;
      overall: Record<string, EvalMetric>;
      per_language: Record<string, Record<string, EvalMetric>>;
    }>;
  };
  misclassified_benign?: Record<string, Record<string, Record<string, BenignFalsePositive[]>>>;
  misclassified_examples?: {
    dataset: string;
    system: string;
    id: string;
    language: string;
    expected: string;
    predicted: string;
    text: string;
  }[];
  dataset_sizes?: { synthetic: number; handwritten_seen_dev: number };
  metrics?: Record<string, Record<string, EvalMetric>>;
  per_language?: Record<string, Record<string, Record<string, EvalMetric>>>;
  per_scam_type?: Record<string, Record<string, Record<string, EvalMetric>>>;
  entity_extraction?: Record<string, {
    precision: number;
    recall: number;
    true_positive: number;
    false_positive: number;
    false_negative: number;
  }>;
  hybrid_vs_rules?: Record<string, { result: string; hybrid_f1_delta_vs_rules: number }>;
};

const API_BASE_URL = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "");
const apiUrl = (path: string) => `${API_BASE_URL}${path}`;

const samples = [
  { key: "sample0", message: "Your bank debit alert: Rs. 500 was spent. Review it in your official app. Never share your OTP." },
  { key: "sample1", message: "Guaranteed 100% profit. Double your money in 7 days. Pay Rs. 5000 now to this individual UPI account." },
  { key: "sample2", message: "Pakka munafa aur 10% daily return. Abhi join karo aur payment kijiye." },
  { key: "sample3", message: "A SIP invests a fixed amount regularly. Returns vary with the market and losses are possible." },
  { key: "sample4", message: "This investment can lose value. Read the public information and take time before deciding." },
  { key: "sample5", message: "Bhai, guaranteed profit ke liye abhi UPI par registration fee bhejo." },
  { key: "sample6", message: "Install this APK and share your screen so our adviser can unlock your profit." },
  { key: "sample7", message: "आपके खाते में भुगतान आया है। विवरण देखने के लिए बैंक की आधिकारिक ऐप खोलें।" },
];

function MetricsTable({ systems, language }: { systems: Record<string, EvalMetric>; language: Language }) {
  const { t: translate } = useTranslation();
  const t = (key: string) => String(translate(key, { lng: language, defaultValue: key }));
  const systemNames: Record<string, string> = {
    rules_only: t("rulesOnly"),
    ml_only: t("mlOnly"),
    hybrid: t("hybrid"),
  };
  return <div className="table-scroll" tabIndex={0}><table><thead><tr><th>{t("metricSystem")}</th><th>{t("precision")}</th><th>{t("recall")}</th><th>{t("f1")}</th><th>{t("fpr")}</th><th>{t("confusion")}</th></tr></thead>
    <tbody>{Object.entries(systems).map(([system, metrics]) => <tr key={system}><th>{systemNames[system] ?? system.replaceAll("_", " ")}</th><td>{metrics.precision.toFixed(3)}</td><td>{metrics.recall.toFixed(3)}</td><td>{metrics.f1.toFixed(3)}</td><td>{metrics.false_positive_rate.toFixed(3)}</td><td>{metrics.confusion_matrix.true_negative} / {metrics.confusion_matrix.false_positive} / {metrics.confusion_matrix.false_negative} / {metrics.confusion_matrix.true_positive}</td></tr>)}</tbody>
  </table></div>;
}

function localizedDataset(dataset: string, language: Language) {
  const names: Record<string, string> = language === "hi"
    ? { synthetic_grouped_oof: "स्वयं-लिखित सिंथेटिक समूहित OOF", handwritten_seen_dev: "हस्तलिखित देखा गया विकास सेट" }
    : { synthetic_grouped_oof: "Synthetic / self-written grouped OOF", handwritten_seen_dev: "Handwritten / self-written seen development set" };
  return names[dataset] ?? dataset.replaceAll("_", " ");
}

function displayOverall(level: string, language: Language, t: (key: string) => string) {
  const keys: Record<string, string> = {
    "HIGH-RISK INDICATORS FOUND": "levelHigh",
    "VERIFICATION REQUIRED": "levelRequired",
    "NO OBVIOUS INDICATORS FOUND": "levelNoObvious",
  };
  const key = keys[level];
  return language === "hi" && key ? t(key) : level;
}

function displayMlSignal(signal: string, language: Language, t: (key: string) => string) {
  if (language !== "hi") return signal;
  const translationsBySignal: Record<string, string> = {
    "ML signal: not loaded": t("mlNoModel"),
    "ML signal: text-pattern warning added": t("mlAdded"),
    "ML signal: no secondary warning added": t("mlNoWarning"),
  };
  return translationsBySignal[signal] ?? signal;
}

function displayOfficialTitle(title: string, language: Language, t: (key: string) => string) {
  if (language !== "hi") return title;
  const keys: Record<string, string> = {
    "SEBI investor guidance": "officialSebiInvestor",
    "SEBI intermediary search": "officialSebiSearch",
    "SEBI SCORES": "officialScores",
    "National Cyber Crime Reporting Portal": "officialCyber",
    "Sanchar Saathi Chakshu": "officialChakshu",
  };
  return t(keys[title] ?? "") || title;
}

export default function App() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [reduceEffects, setReduceEffects] = useState(() => window.localStorage.getItem("paypause-reduce-effects") === "true");
  const [menuOpen, setMenuOpen] = useState(false);
  const { t: translate, i18n: locale } = useTranslation();
  const language: Language = locale.resolvedLanguage?.startsWith("hi") ? "hi" : "en";
  const [page, setPage] = useState<Page>("check");
  const [message, setMessage] = useState("");
  const [link, setLink] = useState("");
  const [recipient, setRecipient] = useState("");
  const [payment, setPayment] = useState("");
  const [claimed, setClaimed] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const [checked, setChecked] = useState<string[]>([]);
  const [evalReport, setEvalReport] = useState<EvalReport | null>(null);
  const [rules, setRules] = useState<RuleInfo[] | null>(null);
  const [ruleSearch, setRuleSearch] = useState("");
  const [ruleChainFilter, setRuleChainFilter] = useState("all");
  const [ruleSeverityFilter, setRuleSeverityFilter] = useState("all");
  const t = (key: string) => String(translate(key, { defaultValue: key }));

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    window.localStorage.setItem("paypause-reduce-effects", String(reduceEffects));
  }, [reduceEffects]);

  useEffect(() => {
    if (page !== "eval") return;
    let active = true;
    fetch(apiUrl("/api/eval-report"))
      .then((response) => {
        if (!response.ok) throw new Error("Evaluation report could not be loaded");
        return response.json();
      })
      .then((report: EvalReport) => { if (active) setEvalReport(report); })
      .catch(() => { if (active) setEvalReport({ status: "error" }); });
    return () => { active = false; };
  }, [page]);

  useEffect(() => {
    if (page !== "how") return;
    let active = true;
    fetch(apiUrl("/api/rules"))
      .then((response) => {
        if (!response.ok) throw new Error("Rule catalogue could not be loaded");
        return response.json();
      })
      .then((catalogue: { rules: RuleInfo[] }) => { if (active) setRules(catalogue.rules); })
      .catch(() => { if (active) setRules([]); });
    return () => { active = false; };
  }, [page]);

  async function analyze() {
    setLoading(true);
    setError("");
    setResult(null);
    setChecked([]);
    try {
      const response = await fetch(apiUrl("/api/analyze"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, link: link || null, recipient_name: recipient || null, payment_details: payment || null, claimed_identity: claimed || null }),
      });
      if (!response.ok) throw new Error(`Analysis failed with status ${response.status}`);
      setResult(await response.json() as Result);
    } catch {
      setError(t("loadFailure"));
    } finally {
      setLoading(false);
    }
  }

  function exportReport(format: "json" | "md") {
    if (!result) return;
    const report = format === "json" ? JSON.stringify(result, null, 2) : `# PayPause Report\n\n**Result:** ${result.overall_level}\n\n${result.disclaimers.join("\n\n")}`;
    const blob = new Blob([report], { type: format === "json" ? "application/json" : "text/markdown" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `paypause-report.${format}`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function copySummary() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(`${result.overall_level}\n${result.disclaimers.join("\n")}`);
      setCopyStatus(t("copied"));
    } catch {
      setCopyStatus(t("copyFailed"));
    }
  }

  const chainLabels = [t("chainMessage"), t("chainIdentity"), t("chainPlatform"), t("chainPayment")];
  const titleKeys: Record<string, string> = Object.fromEntries(
    Array.from({ length: 18 }, (_, index) => {
      const id = `R${String(index + 1).padStart(2, "0")}`;
      return [id, `title${id}`];
    }),
  );
  const checkedFindings = result?.findings.filter((finding) => checked.includes(finding.id)) ?? [];
  const uncheckedFindings = result?.findings.filter((finding) => !checked.includes(finding.id)) ?? [];

  return (
    <div className={theme === "light" ? "app light" : "app"}>
      <header>
        <button className="brand" aria-label={t("home")} onClick={() => setPage("check")}><span className="pause"><Pause size={18} /></span><strong>PayPause</strong></button>
        <button
          type="button"
          className="menu-button"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        <nav aria-label={t("primaryNavigation")} className={menuOpen ? "open" : ""}>
          <button onClick={() => { setPage("check"); setMenuOpen(false); }} className={page === "check" ? "active" : ""}>{t("navCheck")}</button>
          <button onClick={() => { setPage("how"); setMenuOpen(false); }} className={page === "how" ? "active" : ""}>{t("navHow")}</button>
          <button onClick={() => { setPage("eval"); setMenuOpen(false); }} className={page === "eval" ? "active" : ""}>{t("navEval")}</button>
          <button onClick={() => { setPage("limits"); setMenuOpen(false); }} className={page === "limits" ? "active" : ""}>{t("navLimits")}</button>
          <button onClick={() => { setPage("lost"); setMenuOpen(false); }} className={page === "lost" ? "active" : ""}>{t("navLost")}</button>
        </nav>
        <div className="header-actions">
          <label className="language-control">{t("language")}
            <select aria-label={t("language")} value={language} onChange={(event) => { void locale.changeLanguage(event.target.value as Language); }}>
              <option value="en">English</option><option value="hi">हिन्दी</option>
            </select>
          </label>
          <div className="theme-control">
            <Sun size={16} aria-hidden="true" />
            <Switch
              checked={theme === "light"}
              label={theme === "dark" ? t("switchLight") : t("switchDark")}
              onCheckedChange={(checked) => setTheme(checked ? "light" : "dark")}
            />
            <Moon size={16} aria-hidden="true" />
          </div>
        </div>
      </header>

      <main>
        {page === "how" && <Suspense fallback={null}><HowItWorksPage><section className="hero">
          <p className="eyebrow">{t("howEyebrow")}</p><h1>{t("howTitle")}</h1>
          <Card className="prose"><p>{t("howIntro")}</p>
            <ol className="steps">
              <li><strong>{t("messageStep")}</strong><p>{t("messageStepBody")}</p></li>
              <li><strong>{t("identityStep")}</strong><p>{t("identityStepBody")}</p></li>
              <li><strong>{t("platformStep")}</strong><p>{t("platformStepBody")}</p></li>
              <li><strong>{t("paymentStep")}</strong><p>{t("paymentStepBody")}</p></li>
            </ol>
          </Card>
          <div className="card rule-card"><h2>{t("ruleCatalogue")}</h2>
            {rules === null && <p>{t("evalLoading")}</p>}
            {rules?.length === 0 && <p role="alert">{t("rulesUnavailable")}</p>}
            {rules && rules.length > 0 && <>
              <div className="rule-filters">
                <label>{t("search")}<input value={ruleSearch} onChange={(event) => setRuleSearch(event.target.value)} /></label>
                <label>{t("ruleChain")}<select value={ruleChainFilter} onChange={(event) => setRuleChainFilter(event.target.value)}><option value="all">All</option><option value="message">Message</option><option value="identity">Identity</option><option value="platform">Platform</option><option value="payment">Payment</option></select></label>
                <label>{t("ruleSeverity")}<select value={ruleSeverityFilter} onChange={(event) => setRuleSeverityFilter(event.target.value)}><option value="all">All</option><option value="critical">Critical</option><option value="warning">Warning</option><option value="info">Info</option></select></label>
              </div>
              <div className="table-scroll" tabIndex={0}><table>
              <thead><tr><th>ID</th><th>{t("findings")}</th><th>{t("ruleSeverity")}</th><th>{t("ruleChain")}</th><th>{t("ruleStatus")}</th></tr></thead>
              <tbody>{rules.filter((rule) => {
                const matchesSearch = `${rule.id} ${rule.title}`.toLowerCase().includes(ruleSearch.toLowerCase());
                return matchesSearch && (ruleChainFilter === "all" || rule.chain_link === ruleChainFilter) && (ruleSeverityFilter === "all" || rule.severity === ruleSeverityFilter);
              }).map((rule) => <tr key={rule.id}><th>{rule.id}</th><td>{language === "hi" ? t(`title${rule.id}`) : rule.title}</td><td>{t(`severity${rule.severity[0].toUpperCase()}${rule.severity.slice(1)}`)}</td><td>{t(`chain${rule.chain_link[0].toUpperCase()}${rule.chain_link.slice(1)}`)}</td><td>{t("ruleAvailable")}</td></tr>)}</tbody>
            </table></div></>}
          </div>
        </section></HowItWorksPage></Suspense>}

        {page === "eval" && <Suspense fallback={null}><EvaluationPage><section className="hero">
          <p className="eyebrow">{t("evalEyebrow")}</p><h1>{t("evalTitle")}</h1>
          <div className="card prose">
            <p className="warning-note"><strong>{t("evalWarning")}</strong></p>
            <p>{t("operatingPointNote")}</p>
            {!evalReport && <p>{t("evalLoading")}</p>}
            {evalReport?.status === "empty" && <p>{t("evalEmpty")}</p>}
            {evalReport?.status === "error" && <p role="alert">{t("evalError")}</p>}
            {evalReport && evalReport.status !== "error" && <section className="blind-report" aria-labelledby="blind-report-heading">
              <h2 id="blind-report-heading">{t("blindStatus")}</h2>
              {evalReport.blind_report ? <>
                <p>{t("blindEvaluated")}: {evalReport.blind_report.record_count}</p>
                {Object.entries(evalReport.blind_report.operating_points).map(([point, pointReport]) => <div key={point}>
                  <h3>{point === "high_risk_only" ? t("operatingPointHigh") : t("operatingPointReview")}</h3>
                  <p>{t("positiveDefinition")}: {pointReport.positive_definition}</p>
                  <MetricsTable systems={pointReport.overall} language={language} />
                  {Object.entries(pointReport.per_language).map(([blindLanguage, systems]) => <section key={blindLanguage}>
                    <h4>{t("languageLabel")}: {blindLanguage}</h4>
                    <MetricsTable systems={systems} language={language} />
                  </section>)}
                </div>)}
              </> : <p>{t("blindNotRun")}</p>}
            </section>}
            {evalReport?.operating_points && <>
              <h2>{t("datasetSize")}</h2>
              <p>{t("evalDataLabel")}</p>
              <p>{evalReport.dataset_sizes?.synthetic} {t("syntheticRecords")} · {evalReport.dataset_sizes?.handwritten_seen_dev} {t("handwrittenRecords")}</p>
              <p><strong>{t("provenance")}:</strong> {evalReport.data_provenance ?? t("provenanceValue")}</p>
              <p><strong>{t("gitCommit")}:</strong> {evalReport.git_commit}</p>
              {evalReport.training_data && <div>
                <h3>{t("groupSplit")}</h3>
                <p>{evalReport.training_data.records} {t("groupRecords")} · {evalReport.training_data.template_id_group_count} {t("templateGroups")} · {evalReport.training_data.group_kfold_splits} {t("groupSplits")} · {t("groupField")}: {evalReport.training_data.group_field}</p>
                <p>{t("groupSplitDetails")}</p>
                <p>{t("handwrittenUsed")}: {evalReport.training_data.handwritten_used_for_model_training_or_calibration ? (language === "hi" ? "हाँ" : "yes") : (language === "hi" ? "नहीं" : "no")}</p>
                <p>{t("ruleDevelopment")}: {evalReport.training_data.handwritten_used_for_rule_development ? (language === "hi" ? "हाँ" : "yes") : (language === "hi" ? "नहीं" : "no")}</p>
              </div>}
              {Object.entries(evalReport.operating_points).map(([point, pointMetrics]) => (
                <section className="evaluation-point" key={point}>
                  <h2>{point === "high_risk_only" ? t("operatingPointHigh") : t("operatingPointReview")}</h2>
                  <p><strong>{t("positiveDefinition")}:</strong> {pointMetrics.positive_definition}</p>
                  {(["synthetic_grouped_oof", "handwritten_seen_dev"] as const).map((dataset) => {
                    const systems = pointMetrics[dataset];
                    return <section key={dataset} className="dataset-metrics">
                      <h3>{localizedDataset(dataset, language)}</h3>
                      <p>{t("evalDataLabel")}</p>
                      <Suspense fallback={null}>
                        <MetricChart
                          systems={systems}
                          labels={{ rules: t("rulesOnly"), ml: t("mlOnly"), hybrid: t("hybrid") }}
                          title={`${localizedDataset(dataset, language)}: ${t("precision")}, ${t("recall")}, ${t("f1")}`}
                        />
                      </Suspense>
                      <MetricsTable systems={systems} language={language} />
                    </section>;
                  })}
                </section>
              ))}
              {evalReport.hybrid_vs_rules && <><h2>{t("hybridVsRules")}</h2><ul>{Object.entries(evalReport.hybrid_vs_rules).map(([dataset, comparison]) => <li key={dataset}>{localizedDataset(dataset, language)}: {t("hybrid")} {t(`result${comparison.result[0].toUpperCase()}${comparison.result.slice(1)}`)}; {t("f1Difference")} {comparison.hybrid_f1_delta_vs_rules.toFixed(3)}.</li>)}</ul></>}
              {evalReport.per_language && <><h2>{t("languageBreakdown")}</h2>{Object.entries(evalReport.per_language).map(([dataset, groups]) => <div key={dataset}><h3>{localizedDataset(dataset, language)}</h3>{Object.entries(groups).map(([groupLanguage, systems]) => <div key={groupLanguage}><h4>{groupLanguage === "en" ? "English" : groupLanguage === "hi" ? (language === "hi" ? "हिन्दी" : "Hindi") : groupLanguage}</h4><MetricsTable systems={systems} language={language} /></div>)}</div>)}</>}
              {evalReport.per_scam_type && <><h2>{t("scamBreakdown")}</h2>{Object.entries(evalReport.per_scam_type).map(([dataset, groups]) => <div key={dataset}><h3>{localizedDataset(dataset, language)}</h3>{Object.entries(groups).map(([category, systems]) => <div key={category}><h4>{category}</h4><MetricsTable systems={systems} language={language} /></div>)}</div>)}</>}
              {evalReport.entity_extraction && <><h2>{t("entityMetrics")}</h2><div className="table-scroll" tabIndex={0}><table><thead><tr><th>{t("entityType")}</th><th>{t("precision")}</th><th>{t("recall")}</th><th>{t("entityCounts")}</th></tr></thead><tbody>{Object.entries(evalReport.entity_extraction).map(([entity, metrics]) => <tr key={entity}><th>{entity}</th><td>{metrics.precision.toFixed(3)}</td><td>{metrics.recall.toFixed(3)}</td><td>{metrics.true_positive} / {metrics.false_positive} / {metrics.false_negative}</td></tr>)}</tbody></table></div></>}
              {evalReport.misclassified_examples && <details className="misclassified">
                <summary>{t("misclassified")} ({evalReport.misclassified_examples.length})</summary>
                <div className="table-scroll" tabIndex={0}><table><thead><tr><th>{t("exampleId")}</th><th>{t("dataset")}</th><th>{t("metricSystem")}</th><th>{t("languageLabel")}</th><th>{t("expectedLabel")}</th><th>{t("predictedLabel")}</th><th>{t("textLabel")}</th></tr></thead>
                  <tbody>{evalReport.misclassified_examples.map((item, index) => <tr key={`${item.id}-${item.system}-${index}`}><th>{item.id}</th><td>{item.dataset}</td><td>{item.system}</td><td>{item.language}</td><td>{item.expected}</td><td>{item.predicted}</td><td>{item.text}</td></tr>)}</tbody>
                </table></div>
              </details>}
              {evalReport.misclassified_benign && <section className="misclassified-benign">
                <h2>{t("falsePositiveExamples")}</h2>
                {Object.entries(evalReport.misclassified_benign).map(([point, datasets]) => <details key={point}>
                  <summary>{point === "high_risk_only" ? t("operatingPointHigh") : t("operatingPointReview")}</summary>
                  {Object.entries(datasets).map(([dataset, systems]) => <section key={dataset}>
                    <h3>{localizedDataset(dataset, language)}</h3>
                    {Object.entries(systems).map(([system, examples]) => <details key={system}>
                      <summary>{t(system === "rules_only" ? "rulesOnly" : system === "ml_only" ? "mlOnly" : "hybrid")} ({examples.length})</summary>
                      <ul>{examples.map((item) => <li key={item.id}><strong>{item.id} · {item.language}</strong>: {item.text}</li>)}</ul>
                    </details>)}
                  </section>)}
                </details>)}
              </section>}
            </>}
          </div>
        </section></EvaluationPage></Suspense>}

        {page === "limits" && <Suspense fallback={null}><LimitsAndPrivacyPage><section className="hero">
          <p className="eyebrow">{t("limitsEyebrow")}</p><h1>{t("limitsTitle")}</h1>
          <Card className="prose">
            <h2>{t("limitsEyebrow")}</h2><p>{t("limitRole")}</p><p>{t("limitScores")}</p><p>{t("limitModel")}</p>
            <h2>{t("privacyTitle")}</h2><p>{t("privacyBody")}</p><p>{t("privacyAdvice")}</p>
          </Card>
        </section></LimitsAndPrivacyPage></Suspense>}

        {page === "lost" && <Suspense fallback={null}><LostMoneyPage><section className="hero">
          <p className="eyebrow">{t("lostEyebrow")}</p><h1>{t("lostTitle")}</h1>
          <div className="card prose"><p>{t("lostIntro")}</p>
            <ol className="steps"><li>{t("lostStep1")}</li><li>{t("lostStep2")}</li><li>{t("lostStep3")}</li><li>{t("lostStep4")}</li></ol>
            <p><a href="https://cybercrime.gov.in/" target="_blank" rel="noopener noreferrer">{t("cyberPortal")}</a> <span className="muted">— {t("linkVerificationStatus")}</span></p>
            <p className="warning-note">{t("lostCaution")}</p>
          </div>
        </section></LostMoneyPage></Suspense>}

        {page === "check" && <CheckPage>
          <section className="hero">
            <p className="eyebrow">{t("checkEyebrow")}</p><h1>{t("checkTitle")}</h1><p className="lead">{t("checkIntro")}</p>
            <div className="trust-chips" aria-label="Privacy and result characteristics">
              <span>{language === "hi" ? "कोई संदेश संग्रहीत नहीं" : "No messages stored"}</span>
              <span>{language === "hi" ? "कोई सुरक्षा निर्णय नहीं" : "No verdicts"}</span>
              <span>{language === "hi" ? "हर संकेत समझाया गया" : "Explains every flag"}</span>
            </div>
            <button
              type="button"
              className="effects-toggle"
              aria-pressed={reduceEffects}
              onClick={() => setReduceEffects((current) => !current)}
            >
              {t(reduceEffects ? "restoreEffects" : "reduceEffects")}
            </button>
            <div className="hero-scene-frame">
              <SceneHost mode="hero" labels={chainLabels} reduceEffects={reduceEffects} />
            </div>
          </section>
          <section className="layout">
            <form className="card" onSubmit={(event) => { event.preventDefault(); void analyze(); }}>
              <div className="form-heading">
                <h2>{t("details")}</h2>
                <label className="sample-control">{t("sample")}
                  <select aria-label={t("sample")} value="" onChange={(event) => {
                    if (event.target.value === "") return;
                    const sample = samples[Number(event.target.value)];
                    setMessage(sample.message);
                    setResult(null);
                    setError("");
                  }}>
                    <option value="">{t("sampleNone")}</option>
                    {samples.map((sample, index) => <option value={index} key={sample.key}>{t(sample.key)}</option>)}
                  </select>
                </label>
              </div>
              <label>{t("messageLabel")}
                <textarea value={message} maxLength={5000} required onChange={(event) => setMessage(event.target.value)} placeholder={t("messagePlaceholder")} />
                <small>{message.length}/5000</small>
              </label>
              <div className="grid">
                <label>{t("linkLabel")}<input value={link} onChange={(event) => setLink(event.target.value)} /></label>
                <label>{t("recipientLabel")}<input value={recipient} onChange={(event) => setRecipient(event.target.value)} /></label>
                <label>{t("paymentLabel")}<input value={payment} onChange={(event) => setPayment(event.target.value)} /></label>
                <label>{t("claimedLabel")}<input value={claimed} onChange={(event) => setClaimed(event.target.value)} /></label>
              </div>
              <div className="actions">
                <Button type="submit" variant="primary" className="primary" disabled={loading || !message.trim()}>{loading ? t("checking") : t("checkButton")}</Button>
                <Button type="button" variant="secondary" className="secondary" onClick={() => { setMessage(""); setLink(""); setRecipient(""); setPayment(""); setClaimed(""); setResult(null); setChecked([]); setError(""); }}>{t("clear")}</Button>
              </div>
            </form>
            <aside className="card live-preview" aria-label={language === "hi" ? "संदेश पूर्वावलोकन" : "Message preview"}>
              <h2>{language === "hi" ? "पूर्वावलोकन" : "Live preview"}</h2>
              {message.trim() ? <p className="message-preview-text">{message}</p> : <p className="muted">{language === "hi" ? "जाँच शुरू करने के लिए संदेश पेस्ट करें या उदाहरण चुनें।" : "Paste a message or choose a sample to begin."}</p>}
              <small>{message.length}/5000</small>
            </aside>
            {loading && <div className="card skeleton-state" role="status" aria-label={t("checking")}><span className="pause"><Pause size={18} /></span><div className="skeleton-line" /><div className="skeleton-line short" /></div>}
            {error && <p role="alert" className="error-note">{error}</p>}

            {result && <section
              className="card result"
              aria-live="polite"
            >
              <div
                className={`banner ${result.overall_level === "HIGH-RISK INDICATORS FOUND" ? "critical" : "verify"}`}
              >
                <span>{displayOverall(result.overall_level, language, t)}</span><p>{result.overall_level === "NO OBVIOUS INDICATORS FOUND" ? t("disclaimer") : t("useOfficial")}</p>
              </div>
              <p className="muted">{t("resultLanguage")}: {result.language}</p>
              <MessageViewer message={message} findings={result.findings} language={language} t={t} />
              <h2>{t("chain")}</h2>
              <div className="chain-scene-frame">
                <SceneHost
                  mode="result"
                  statuses={(["message", "identity", "platform", "payment"] as const).map((key) => result.chain[key]?.status ?? "UNKNOWN")}
                  reduceEffects={reduceEffects}
                  verdict={result.overall_level}
                />
                <Suspense fallback={null}>
                  <ChainView chain={result.chain} labels={chainLabels} findings={result.findings} language={language} t={t} />
                </Suspense>
              </div>
              <h2>{t("findings")}</h2>
              {result.findings.length === 0 && <p className="muted">{t("noFindings")}</p>}
              {uncheckedFindings.map((finding) => (
                <article className="finding" key={finding.id}>
                  <div>
                    <span className={`severity ${finding.severity}`}>{t(`severity${finding.severity[0].toUpperCase()}${finding.severity.slice(1)}`)}</span>
                    <h3><button
                      type="button"
                      className="finding-jump"
                      disabled={finding.evidence.length === 0}
                      onClick={() => document.getElementById(`evidence-${finding.id}`)?.scrollIntoView({
                        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
                        block: "center",
                      })}
                    >{t(titleKeys[finding.id] ?? "") || finding.title}</button></h3>
                    <p>{language === "hi" ? finding.explanation_hi : finding.explanation_en}</p>
                    <small><strong>{t("whatToCheck")}</strong> {language === "hi" ? t("entityCheck") : finding.what_to_check}</small>
                  </div>
                  <label className="check"><input type="checkbox" checked={false} onChange={() => setChecked((current) => [...current, finding.id])} /> {t("noCheck")}</label>
                </article>
              ))}
              {checkedFindings.length > 0 && <section className="checked-list" aria-labelledby="checked-heading">
                <h3 id="checked-heading">{t("checkedHeading")}</h3>
                {checkedFindings.map((finding) => <article className="checked-item" key={finding.id}>
                  <strong>{t(titleKeys[finding.id] ?? "") || finding.title}</strong>
                  <label className="check"><input type="checkbox" checked onChange={() => setChecked((current) => current.filter((id) => id !== finding.id))} /> {t("noCheck")}</label>
                </article>)}
              </section>}
              {result.points_breakdown?.length > 0 && <section className="points-breakdown">
                <h3>{language === "hi" ? "यह स्तर क्यों मिला" : "Why this level"}</h3>
                <ul>{result.points_breakdown.map((point) => <li key={`${point.rule}-${point.points}`}><strong>{point.rule}</strong>: {point.points} points ({point.severity})</li>)}</ul>
              </section>}
              {result.entities.length > 0 && <section className="entity-table">
                <h3>{language === "hi" ? "निकाली गई जानकारी" : "Extracted entities"}</h3>
                <div className="table-scroll" tabIndex={0}><table>
                  <thead><tr><th>{language === "hi" ? "प्रकार" : "Type"}</th><th>{language === "hi" ? "मान" : "Value"}</th><th>{language === "hi" ? "संदर्भ" : "Confidence note"}</th></tr></thead>
                  <tbody>{result.entities.map((entity, index) => <tr key={`${entity.type}-${index}`}><th>{entity.type}</th><td>{entity.type === "upi_id" || entity.type === "account" ? "••••••" : entity.value}</td><td>{entity.confidence_note}</td></tr>)}</tbody>
                </table></div>
              </section>}
              <div className="official-checks"><h3>{t("useOfficial")}</h3>
                {result.official_checks.map((check) => <p key={check.url}><a href={check.url} target="_blank" rel="noopener noreferrer">{displayOfficialTitle(check.title, language, t)}</a> <span className="muted">— {language === "hi" ? t("linkVerificationStatus") : check.verified_on ?? t("linkVerificationStatus")}</span></p>)}
              </div>
              <div className="tool-row">
                <Button type="button" variant="secondary" onClick={() => void copySummary()}><Copy size={16} /> {t("copy")}</Button>
                <Button type="button" variant="secondary" onClick={() => exportReport("md")}><Download size={16} /> {t("markdown")}</Button>
                <Button type="button" variant="secondary" onClick={() => exportReport("json")}><Download size={16} /> {t("json")}</Button>
                <Button type="button" variant="secondary" onClick={() => window.print()}>{t("print")}</Button>
                {copyStatus && <span role="status">{copyStatus}</span>}
              </div>
              <p className="ml">{displayMlSignal(result.ml_signal, language, t)}</p>
            </section>}
          </section>
        </CheckPage>}
      </main>
      <footer><strong>{t("footerAid")}</strong><span>{t("footerPrivacy")}</span></footer>
    </div>
  );
}
