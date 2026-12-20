import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { BatchWriteCommand, DynamoDBDocumentClient, GetCommand, PutCommand, QueryCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { emptyStats } from './rewards';
import type { Stats, Topic } from './types';

const doc = DynamoDBDocumentClient.from(new DynamoDBClient({}), { marshallOptions: { removeUndefinedValues: true } });
const TableName = process.env.TABLE_NAME!;

/** Single table: PK = USER#<id>, SK = SUBJECT#.. | TOPIC#<subject>#<topic> | PLAN#.. | SESSION#.. | UPLOAD#.. | STATS */
export const pk = (userId: string) => `USER#${userId}`;

export async function get<T>(userId: string, SK: string): Promise<T | undefined> {
  return (await doc.send(new GetCommand({ TableName, Key: { PK: pk(userId), SK }, ConsistentRead: true }))).Item as T | undefined;
}

export async function put(userId: string, SK: string, item: object, onlyIfNew = false): Promise<void> {
  await doc.send(new PutCommand({
    TableName, Item: { ...item, PK: pk(userId), SK },
    ConditionExpression: onlyIfNew ? 'attribute_not_exists(PK)' : undefined,
  }));
}

export async function query<T>(userId: string, prefix: string): Promise<T[]> {
  const items: T[] = [];
  let ExclusiveStartKey: Record<string, unknown> | undefined;
  do {
    const r = await doc.send(new QueryCommand({
      TableName, ExclusiveStartKey, ConsistentRead: true,
      KeyConditionExpression: 'PK = :p AND begins_with(SK, :s)',
      ExpressionAttributeValues: { ':p': pk(userId), ':s': prefix },
    }));
    items.push(...((r.Items ?? []) as T[]));
    ExclusiveStartKey = r.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  return items;
}

/** Sets the given attributes. `when` adds a condition: attribute `name` must equal `equals`. */
export async function update(userId: string, SK: string, values: object, when?: { name: string; equals: unknown }): Promise<void> {
  const entries = Object.entries(values).filter(([, v]) => v !== undefined);
  const names: Record<string, string> = {};
  const vals: Record<string, unknown> = {};
  const sets = entries.map(([k, v], i) => { names[`#k${i}`] = k; vals[`:v${i}`] = v; return `#k${i} = :v${i}`; });
  if (when) { names['#w'] = when.name; vals[':w'] = when.equals; }
  await doc.send(new UpdateCommand({
    TableName, Key: { PK: pk(userId), SK },
    UpdateExpression: `SET ${sets.join(', ')}`,
    ConditionExpression: when ? '#w = :w' : 'attribute_exists(PK)',
    ExpressionAttributeNames: names, ExpressionAttributeValues: vals,
  }));
}

/** Adds to number attributes atomically (creates the item if needed). Used for the usage counters. */
export async function increment(userId: string, SK: string, counters: Record<string, number>): Promise<void> {
  const names: Record<string, string> = {};
  const vals: Record<string, number> = {};
  const adds = Object.entries(counters).map(([k, v], i) => { names[`#k${i}`] = k; vals[`:v${i}`] = v; return `#k${i} :v${i}`; });
  await doc.send(new UpdateCommand({ TableName, Key: { PK: pk(userId), SK }, UpdateExpression: `ADD ${adds.join(', ')}`, ExpressionAttributeNames: names, ExpressionAttributeValues: vals }));
}

export async function removeAll(userId: string, sks: string[]): Promise<void> {
  await batch(sks.map((SK) => ({ DeleteRequest: { Key: { PK: pk(userId), SK } } })));
}
export async function putAll(userId: string, rows: { SK: string }[]): Promise<void> {
  await batch(rows.map((r) => ({ PutRequest: { Item: { ...r, PK: pk(userId) } } })));
}
async function batch(requests: object[]): Promise<void> {
  for (let i = 0; i < requests.length; i += 25) {
    let pending: any = { [TableName]: requests.slice(i, i + 25) };
    for (let attempt = 0; pending && Object.keys(pending).length; attempt++) {
      if (attempt > 6) throw new Error('DynamoDB batch write kept being throttled');
      if (attempt) await new Promise((r) => setTimeout(r, 100 * 2 ** attempt));
      pending = (await doc.send(new BatchWriteCommand({ RequestItems: pending }))).UnprocessedItems;
    }
  }
}

export const topicSk = (subjectId: string, topicId: string) => `TOPIC#${subjectId}#${topicId}`;
export const allTopics = (userId: string) => query<Topic>(userId, 'TOPIC#');
export const getStats = async (userId: string): Promise<Stats> => (await get<Stats>(userId, 'STATS')) ?? emptyStats();

/** Optimistic locking so two simultaneous requests cannot overwrite each other's XP. */
export async function saveStats(userId: string, change: (s: Stats) => Stats): Promise<Stats> {
  for (let attempt = 0; ; attempt++) {
    const current = await getStats(userId);
    const next = change(current);
    try {
      await doc.send(new PutCommand({
        TableName, Item: { ...next, PK: pk(userId), SK: 'STATS' },
        ConditionExpression: 'attribute_not_exists(PK) OR version = :v',
        ExpressionAttributeValues: { ':v': current.version },
      }));
      return next;
    } catch (e: any) {
      if (e.name !== 'ConditionalCheckFailedException' || attempt >= 3) throw e;
    }
  }
}
