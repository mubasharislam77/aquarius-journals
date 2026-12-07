"use server";

import { isObjectId } from "@/lib/db";
import { Deposit } from "@/lib/models/deposit";
import { OjsPublication } from "@/lib/models/publication";
import { crossrefSecrets, nativeOptions, ojsSecrets, readIntegration, toIntegrationView } from "@/lib/export/ojs-settings";
import { loadScope } from "@/lib/export/ojs-scope";
import { batchIdFor, crossrefPlan, nativeFiles } from "@/lib/export/ojs-prepare";
import { fetchResult, submitDeposit } from "@/lib/export/crossref-deposit";
import { loadHistory, toDepositView, toPublicationView, userNames } from "@/lib/export/ojs-history";
import { ojsContextId, sendBlockers, sendToOjs } from "@/lib/export/ojs-send";
import type { DepositView, PublicationView, PublishHistory, PublishScope } from "@/lib/export/ojs-types";
import { User } from "@/lib/models";
import { AccessError, requireJournalMember, requireUserId } from "@/app/actions/access";

type Result<T> = { ok: true; value: T } | { ok: false; error: string };

async function run<T>(fn: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, value: await fn() };
  } catch (error) {
    if (error instanceof AccessError) return { ok: false, error: error.message };
    console.error(error);
    return { ok: false, error: "Something went wrong. Try again." };
  }
}

const scopeOf = (v: string): PublishScope => {
  if (v !== "article" && v !== "issue") throw new AccessError("Unknown publishing scope.");
  return v;
};

export async function publishHistory(scope: string, id: string): Promise<Result<PublishHistory>> {
  return run(async () => {
    const data = await loadScope(scopeOf(scope), id, "article.view");
    return loadHistory(data.scope, data.id);
  });
}

export async function depositToCrossref(scope: string, id: string, urls: Record<string, string> = {}): Promise<Result<DepositView>> {
  return run(async () => {
    const data = await loadScope(scopeOf(scope), id, "article.publish");
    const doc = await readIntegration(data.journalId);
    const view = toIntegrationView(doc);
    const { login, password } = crossrefSecrets(doc);
    if (!login || !password) throw new AccessError("Add Crossref credentials in Integrations first.");
    const user = await User.findById(data.userId).select("email name").lean();
    const clean = Object.fromEntries(Object.entries(urls).filter(([k, v]) => isObjectId(k) && typeof v === "string" && v.length < 500));
    const plan = crossrefPlan(data, view, user?.email ?? "", clean);
    const blocking = plan.problems.filter((p) => p.severity === "error");
    if (blocking.length) throw new AccessError(`Fix ${blocking.length} problem${blocking.length === 1 ? "" : "s"} first: ${blocking[0].message}`);
    const batchId = batchIdFor(data);
    const test = view.crossref.testMode;
    const outcome = await submitDeposit({ login, password, test }, `${batchId}.xml`, plan.build(batchId));
    const saved = await Deposit.create({
      journalId: data.journalId,
      scope: data.scope,
      targetId: data.id,
      userId: data.userId,
      batchId,
      test,
      status: outcome.ok ? "submitted" : "error",
      dois: plan.dois,
      resourceUrls: plan.items.map((i) => i.resourceUrl),
      message: outcome.message,
      httpStatus: outcome.httpStatus,
    });
    return toDepositView(saved.toObject() as never, new Map([[data.userId, user?.name ?? ""]]));
  });
}

export async function checkDeposit(depositId: string): Promise<Result<DepositView>> {
  return run(async () => {
    const userId = await requireUserId();
    if (!isObjectId(depositId)) throw new AccessError("Deposit not found.");
    const deposit = await Deposit.findById(depositId);
    if (!deposit) throw new AccessError("Deposit not found.");
    await requireJournalMember(deposit.journalId.toString(), "article.view");
    const fresh = deposit.checkedAt && Date.now() - deposit.checkedAt.getTime() < 10_000;
    const open = deposit.status === "submitted" || deposit.status === "queued";
    if (open && !fresh) {
      const doc = await readIntegration(deposit.journalId.toString());
      const { login, password } = crossrefSecrets(doc);
      if (login && password) {
        const r = await fetchResult({ login, password, test: deposit.test }, deposit.batchId);
        if (r.status !== "error") {
          deposit.status = r.status;
          deposit.counts = r.counts;
          deposit.set("diagnostics", r.diagnostics);
          deposit.log = r.log;
        }
        deposit.message = r.message;
        deposit.httpStatus = r.httpStatus;
        deposit.checkedAt = new Date();
        deposit.checks = (deposit.checks ?? 0) + 1;
        await deposit.save();
      }
    }
    return toDepositView(deposit.toObject() as never, await userNames([deposit.userId, userId]));
  });
}

export async function sendArticleToOjs(articleId: string): Promise<Result<PublicationView>> {
  return run(async () => {
    const data = await loadScope("article", articleId, "article.publish", true);
    const doc = await readIntegration(data.journalId);
    const view = toIntegrationView(doc);
    const target = { baseUrl: view.ojs.baseUrl, journalPath: view.ojs.journalPath, token: ojsSecrets(doc), version: view.ojs.version };
    const options = nativeOptions(view, data.journal);
    const settings = { locale: options.locale, sectionId: view.ojs.sectionId, authorGroupId: view.ojs.authorGroupId, genreId: view.ojs.genreId };
    const blockers = [...(target.baseUrl && target.journalPath ? [] : ["Add the OJS address and journal path in Integrations."]), ...sendBlockers(target, settings)];
    if (blockers.length) throw new AccessError(blockers[0]);
    const bundle = data.bundles[0];
    const files = await nativeFiles(bundle, options.genre);
    const contextId = view.ojs.version === "3.3" ? undefined : await ojsContextId(target);
    const r = await sendToOjs(target, settings, bundle, files, contextId);
    const saved = await OjsPublication.create({ journalId: data.journalId, scope: "article", targetId: data.id, userId: data.userId, method: "api", ojsVersion: view.ojs.version, ...r });
    return toPublicationView(saved.toObject() as never, await userNames([data.userId]));
  });
}
