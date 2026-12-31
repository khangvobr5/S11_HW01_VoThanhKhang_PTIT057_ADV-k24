import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {startTestServer} from './support/app-server.js';

let app;
before(async () => { app = await startTestServer(); });
after(async () => { await app.stop(); });

function toLocalISODate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addLocalDays(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toLocalISODate(d);
}

test('tiêu chí 1: hủy lịch trong tương lai thì được', async () => {
  const tomorrow = addLocalDays(1);
  assert.equal((await app.book({date: tomorrow, title: 'Họp ngày mai', startTime: '09:00', endTime: '10:00'})).status, 201);
  const target = (await app.listBookings()).find((item) => item.title === 'Họp ngày mai');

  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 200);

  const saved = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(saved.status, 'cancelled');
});

test('tiêu chí 2a: hủy lịch đã qua (ngày hôm qua) bị từ chối 409 và giữ nguyên Đã đặt', async () => {
  const yesterday = addLocalDays(-1);
  assert.equal((await app.book({date: yesterday, title: 'Họp hôm qua', startTime: '09:00', endTime: '10:00'})).status, 201);
  const target = (await app.listBookings()).find((item) => item.title === 'Họp hôm qua');

  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 409);

  const saved = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(saved.status, 'booked');
});

test('tiêu chí 2b: hủy lịch hôm nay đã bắt đầu bị từ chối 409 và giữ nguyên Đã đặt', async () => {
  const now = new Date();
  const today = toLocalISODate(now);
  const startTime = '00:00';
  const endTime = '23:59';

  assert.equal((await app.book({roomId: 2, date: today, title: 'Họp đang diễn ra', startTime, endTime})).status, 201);
  const target = (await app.listBookings()).find((item) => item.title === 'Họp đang diễn ra');

  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 409);

  const saved = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(saved.status, 'booked');
});

test('tiêu chí 3: hủy các buổi còn lại chỉ hủy những buổi chưa bắt đầu', async () => {
  const startDate = addLocalDays(-8);
  const bookRes = await app.book({
    roomId: 3,
    date: startDate,
    title: 'Chuỗi họp định kỳ',
    startTime: '10:00',
    endTime: '11:00',
    repeatWeekly: true,
    weeks: 4,
  });
  assert.equal(bookRes.status, 201);

  const seriesBookings = (await app.listBookings()).filter((item) => item.title === 'Chuỗi họp định kỳ');
  assert.equal(seriesBookings.length, 4);

  const pastBookings = seriesBookings.slice(0, 2);
  const futureBookings = seriesBookings.slice(2);

  const response = await app.api(`/api/bookings/${pastBookings[0].id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(response.status, 200);
  assert.deepEqual(response.body.cancelledIds, futureBookings.map((b) => b.id));

  const updated = (await app.listBookings()).filter((item) => item.title === 'Chuỗi họp định kỳ');
  for (const past of pastBookings) {
    assert.equal(updated.find((b) => b.id === past.id).status, 'booked');
  }
  for (const future of futureBookings) {
    assert.equal(updated.find((b) => b.id === future.id).status, 'cancelled');
  }
});
