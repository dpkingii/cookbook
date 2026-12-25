import { dropE2eDatabase, e2eDatabaseUrl, localDatabaseUrl } from "./database";

export default async function teardown() {
  await dropE2eDatabase(e2eDatabaseUrl(localDatabaseUrl()));
}
