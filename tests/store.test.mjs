import assert from 'node:assert/strict';
import test from 'node:test';
import { useStore } from '../src/lib/store.ts';

test('a new search replaces results and clears the old hotel selection', async (t) => {
  const hotel = { id: 2, name: 'New hotel' };
  useStore.getState().setHotels([{ id: 1, name: 'Old hotel' }]);
  useStore.getState().selectHotel(useStore.getState().hotels[0]);
  t.mock.method(globalThis, 'fetch', async (url, request) => {
    assert.equal(url, '/api/chat');
    assert.equal(useStore.getState().isLoading, true);
    assert.deepEqual(JSON.parse(request.body), {
      messages: [{ role: 'user', content: 'Hotels in Tehran' }],
      currentResults: [],
    });
    return Response.json({ content: 'Found one hotel', results: [hotel] });
  });

  await useStore.getState().sendMessage('Hotels in Tehran');

  const state = useStore.getState();
  assert.equal(state.messages.at(-1).content, 'Found one hotel');
  assert.deepEqual(state.hotels, [hotel]);
  assert.equal(state.drawerOpen, true);
  assert.equal(state.detailOpen, false);
  assert.equal(state.selectedHotel, null);
  assert.equal(state.isLoading, false);
});
