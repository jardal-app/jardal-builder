import client from '@/api';

export async function list__Module__({
  page = 1,
  limit = 10,
  search = {},
  sort = {},
  find,
  populate = [],
  select = [],
  count = false
} = {}) {
  const query = { page, limit, search, sort, populate, select, count };
  if (typeof find !== 'undefined') query.find = find;

  const { data } = await client.post('/__module__/list', { query });

  const list = Array.isArray(data?.list) ? data.list : [];
  const out = { list };
  if (typeof data?.count === 'number') out.count = data.count;
  return out;
}

export async function get__Module__ById(id, { populate = [], select = [] } = {}) {
  const { data } = await client.post('/__module__/read', {
    query: {
      find: { _id: id },
      populate,
      select
    }
  });
  return data ?? {};
}

export async function create__Module__(data) {
  const response = await client.post('/__module__/create', { data });
  return response.data;
}

export async function update__Module__(id, payload) {
  const { data } = await client.put(`/__module__/update/${id}`, payload);
  return data;
}

export async function delete__Module__(id) {
  const { data } = await client.delete(`/__module__/delete/${id}`);
  return data;
}

/*@slot:foreignFetchers*/
export default {
  list__Module__,
  get__Module__ById,
  create__Module__,
  update__Module__,
  delete__Module__,
  /*@slot:foreignExports*/
};
