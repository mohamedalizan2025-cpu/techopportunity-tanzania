import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  HEALTH_HISTORY_LIMIT,
  appendObservation,
  isComparableHealthObservation,
  triggerKindForEvent,
  type DiscoveryHealthReport,
  type HealthHistory,
} from "./health";

export interface HealthArtifactPaths {
  reportPath?: string;
  historyPath?: string;
  stepSummaryPath?: string;
}

function validHistory(value: unknown): value is HealthHistory {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<HealthHistory>;
  return candidate.schemaVersion === 1
    && Array.isArray(candidate.observations)
    && candidate.observations.every(isComparableHealthObservation);
}

function normalizeHistoryIdentity(observation: HealthHistory["observations"][number]) {
  const runAttempt = Number(observation.identity.runAttempt);
  const retainedExternalIdentity = observation.identity.event === "workflow_dispatch"
    && observation.identity.triggerKind === "external_schedule"
    && typeof observation.identity.nominalSlot === "string"
    && Number.isFinite(Date.parse(observation.identity.nominalSlot));
  return {
    ...observation,
    identity: {
      ...observation.identity,
      runAttempt: Number.isInteger(runAttempt) && runAttempt > 0 ? runAttempt : 1,
      triggerKind: retainedExternalIdentity
        ? "external_schedule" as const
        : triggerKindForEvent(observation.identity.event),
      actor: typeof observation.identity.actor === "string" ? observation.identity.actor : null,
      nominalSlot: retainedExternalIdentity ? observation.identity.nominalSlot : null,
    },
  };
}

export function loadHealthHistory(historyPath: string | undefined): HealthHistory {
  if (!historyPath || !existsSync(historyPath)) return { schemaVersion: 1, observations: [] };
  try {
    const parsed: unknown = JSON.parse(readFileSync(historyPath, "utf8"));
    if (!validHistory(parsed)) return { schemaVersion: 1, observations: [] };
    return {
      schemaVersion: 1,
      observations: parsed.observations.slice(-HEALTH_HISTORY_LIMIT).map(normalizeHistoryIdentity),
    };
  } catch {
    return { schemaVersion: 1, observations: [] };
  }
}

function writeJsonAtomically(file: string, value: unknown) {
  mkdirSync(path.dirname(file), { recursive: true });
  const temporary = `${file}.tmp`;
  writeFileSync(temporary, `${JSON.stringify(value, null, 2)}\n`, { encoding: "utf8", mode: 0o600 });
  renameSync(temporary, file);
}

function healthMarkdown(report: DiscoveryHealthReport): string {
  const counts = report.anomalies.reduce(
    (total, anomaly) => ({ ...total, [anomaly.severity]: total[anomaly.severity] + 1 }),
    { critical: 0, warning: 0, informational: 0 }
  );
  return [
    "## Discovery health",
    "",
    `- Commit: \`${report.identity.commitSha ?? "unavailable"}\``,
    `- Workflow run: \`${report.identity.workflowRunId ?? "unavailable"}\``,
    `- Trigger / attempt: **${report.identity.triggerKind}** / ${report.identity.runAttempt}`,
    `- Execution: **${report.execution.state}** (${report.execution.durationMs === null ? "duration unavailable" : `${report.execution.durationMs} ms`})`,
    `- Schedule: **${report.schedule.state}** (${report.schedule.reason})`,
    `- Nominal slot / dispatch latency: **${report.schedule.nominalSlot ?? "unknown"}** / ${report.schedule.dispatchLatencyMinutes === null ? "unknown" : `${report.schedule.dispatchLatencyMinutes} minutes`}`,
    `- Sources: ${report.sourceHealth.succeeded}/${report.sourceHealth.attempted} succeeded`,
    ...Object.entries(report.sourceHealth.coverage ?? {}).map(([group, counts]) =>
      `- ${group} publishers: ${counts.succeeded}/${counts.attempted} sources succeeded, ${counts.candidates} candidates, ${counts.qualified} qualified, ${counts.insertedPending} inserted pending`
    ),
    `- Candidates / qualified / inserted pending: ${report.pipelineHealth.metrics.candidatesFound} / ${report.pipelineHealth.metrics.qualifiedCandidates} / ${report.pipelineHealth.metrics.insertedPending}`,
    `- Baseline: **${report.baseline.state}** (${report.baseline.historyDepth}/${report.baseline.requiredHistory} successful prior observations)`,
    `- Anomalies: ${counts.critical} critical, ${counts.warning} warning, ${counts.informational} informational`,
    `- Two-hour readiness: **${report.readiness.state}**`,
    "",
  ].join("\n");
}

export function retainHealthReport(
  report: DiscoveryHealthReport,
  history: HealthHistory,
  paths: HealthArtifactPaths
): HealthHistory {
  const updatedHistory = appendObservation(history, report.observation);
  if (paths.reportPath) writeJsonAtomically(paths.reportPath, report);
  if (paths.historyPath) writeJsonAtomically(paths.historyPath, updatedHistory);
  if (paths.stepSummaryPath) appendFileSync(paths.stepSummaryPath, healthMarkdown(report), "utf8");
  return updatedHistory;
}
