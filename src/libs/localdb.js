import Dexie from "dexie";

export const dbLocal = new Dexie("ElectionDB");
dbLocal.version(1).stores({
  voters: "id, name, voterId, boothNumber, pollingStationAddress, lastUpdated",
});

export const localBulkPut = async (rows) => dbLocal.voters.bulkPut(rows);
export const localGetAll = () => dbLocal.voters.toArray();
export const localUpdate = (id, patch) => dbLocal.voters.update(id, patch);
export const localClear = () => dbLocal.voters.clear();
