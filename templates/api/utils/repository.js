/** Adds the shared query helpers to a model. Put module-specific queries in its repository. */
export function withRepository(Model) {
  Model.withTransaction = async function (work) {
    const session = await this.startSession();
    try {
      return await session.withTransaction(() => work(session));
    } finally {
      await session.endSession();
    }
  };
  Model.upsert = function (filter = {}, data = {}, options = {}) {
    return this.findOneAndUpdate(filter, { $set: data }, { returnDocument: 'after', upsert: true, ...options });
  };
  return Model;
}
