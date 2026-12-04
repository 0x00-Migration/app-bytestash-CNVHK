// better-sqlite3 compatible wrapper over bun:sqlite.
//
// ByteStash (and its SQLite adapter) is written against the better-sqlite3 API. Bun cannot load
// better-sqlite3 because it is a V8 native extension, but bun:sqlite ships the same shape:
// Database#prepare().run/get/all and Database#exec. This wrapper covers exactly the surface the
// app uses (see patches/0002-*.patch) and is the only place that knows about Bun.
import { Database as BunDatabase } from "bun:sqlite";

export default class Database {
  #db;

  constructor(filename, options = {}) {
    // better-sqlite3 options such as `fileMustExist` and `verbose` have no bun:sqlite
    // equivalent; the app only relies on the default (create the file when missing).
    this.filename = filename;
    this.#db = new BunDatabase(filename, { create: true, readwrite: true });
  }

  // better-sqlite3: db.pragma("journal_mode = WAL") returns the pragma result.
  // bun:sqlite only has exec()/query(), so split the assignment form from the read form.
  pragma(source) {
    const statement = String(source).trim().replace(/;+$/, "");
    if (/^[A-Za-z_]+\s*=/i.test(statement) || /wal_checkpoint/i.test(statement)) {
      this.#db.exec(`PRAGMA ${statement}`);
      return [];
    }
    return this.#db.query(`PRAGMA ${statement}`).all();
  }

  prepare(sql) {
    return this.#db.prepare(sql);
  }

  exec(sql) {
    return this.#db.exec(sql);
  }

  transaction(fn) {
    return this.#db.transaction(fn);
  }

  close() {
    return this.#db.close();
  }
}
