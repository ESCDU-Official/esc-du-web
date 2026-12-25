import type { DatabaseAdapterObj, PayloadRequest } from "payload";

type Task = () => void | Promise<void>;

/** Work waiting for its transaction, by transaction ID and then by name. */
const waiting = new Map<number | string, Map<string, Task>>();

/**
 * Runs `task` once the current transaction has really been committed, and
 * never if it is rolled back. Payload's own `afterChange` hooks run *before*
 * the commit, so refreshing the public site from there could cache old content.
 * Tasks with the same name run once.
 */
export async function afterCommit(req: PayloadRequest, name: string, task: Task) {
  const id = await req.transactionID;
  if (!id) {
    throw new Error("The database is not using transactions, so content cannot be published safely.");
  }
  const tasks = waiting.get(id) ?? new Map<string, Task>();
  waiting.set(id, tasks.set(name, task));
}

/** Wraps a database adapter so that `afterCommit` tasks follow its transactions. */
export function withAfterCommit<T extends DatabaseAdapterObj>(adapter: T): T {
  return {
    ...adapter,
    init(args: Parameters<T["init"]>[0]) {
      const db = adapter.init(args);
      const { commitTransaction, rollbackTransaction } = db;

      db.commitTransaction = async function (transaction) {
        const id = await transaction;
        await commitTransaction.call(this, id);
        const tasks = waiting.get(id);
        waiting.delete(id);
        for (const [name, task] of tasks ?? []) {
          try {
            await task();
          } catch (err) {
            // The content is saved; only the follow-up work failed.
            this.payload.logger.error({ err, msg: `The "${name}" step after saving failed` });
          }
        }
      };

      db.rollbackTransaction = async function (transaction) {
        const id = await transaction;
        waiting.delete(id);
        await rollbackTransaction.call(this, id);
      };

      return db;
    },
  };
}
