const { Hall, Spiel, GeocodingCache } = require('../src/models');
const { sequelize } = require('../src/config/database');
const { rememberVenue } = require('../src/repositories/hallRepository');
const geocodingRepository = require('../src/repositories/geocodingRepository');
const { GeocodingService } = require('../src/services/geocodingService');
const { ensureHallHistory } = require('../ops/migrate');

afterEach(() => jest.restoreAllMocks());

test('history updates retain existing coordinates when a source omits them', async () => {
  const hall = { id: 8, update: jest.fn() };
  jest.spyOn(Hall, 'findOrCreate').mockResolvedValue([hall, false]);
  await rememberVenue({ name: 'Halle', street: 'Straße 1', city: 'Berlin' });
  expect(hall.update.mock.calls[0][0]).not.toHaveProperty('latitude');
  expect(hall.update.mock.calls[0][0]).not.toHaveProperty('longitude');
});

test('hall migration is additive, repeatable and links existing games', async () => {
  const columns = {};
  const queryInterface = { describeTable: jest.fn(async () => columns), addColumn: jest.fn(async (table, name, definition) => { columns[name] = definition; }) };
  jest.spyOn(sequelize, 'getQueryInterface').mockReturnValue(queryInterface);
  jest.spyOn(Spiel, 'findAll').mockResolvedValue([{ spielplanId: 1, spielfeldName: 'Halle', spielStrasse: 'Straße 1', spielOrt: 'Berlin', hallId: null }]);
  jest.spyOn(Hall, 'findOrCreate').mockResolvedValue([{ id: 8 }, true]);
  jest.spyOn(Spiel, 'update').mockResolvedValue([1]);
  await ensureHallHistory();
  await ensureHallHistory();
  expect(queryInterface.addColumn).toHaveBeenCalledTimes(1);
  expect(columns.hall_id).toMatchObject({ allowNull: true, onDelete: 'SET NULL', references: { model: 'hallen', key: 'id' } });
  expect(Spiel.update).toHaveBeenCalledWith({ hallId: 8 }, { where: { spielplanId: 1 } });
});

test('persistent positive and negative cache entries avoid external geocoding requests', async () => {
  const service = new GeocodingService({ repository: geocodingRepository });
  const request = jest.spyOn(service.client, 'get');
  const lookup = jest.spyOn(GeocodingCache, 'findByPk').mockResolvedValue({ status: 'success', latitude: 52, longitude: 13 });
  const address = { street: 'Straße 1', postalCode: '10179', city: 'Berlin' };
  expect(await service.geocodeAddress(address)).toEqual({ latitude: 52, longitude: 13 });
  lookup.mockResolvedValue({ status: 'not-found', retryAfter: new Date(Date.now() + 60000) });
  expect(await service.geocodeAddress(address)).toBeNull();
  expect(request).not.toHaveBeenCalled();
});

test('negative cache expires, takes a single database lease and records a retry window', async () => {
  jest.spyOn(GeocodingCache, 'findByPk').mockResolvedValue({ status: 'not-found', retryAfter: new Date(Date.now() - 1) });
  expect((await geocodingRepository.lookup('address')).hit).toBe(false);
  jest.spyOn(GeocodingCache, 'findOrCreate').mockResolvedValue([{}, false]);
  jest.spyOn(GeocodingCache, 'update').mockResolvedValue([0]);
  expect(await geocodingRepository.claim('address')).toBe(false);
  jest.spyOn(GeocodingCache, 'upsert').mockResolvedValue([]);
  await geocodingRepository.save('address', null, true);
  const value = GeocodingCache.upsert.mock.calls[0][0];
  expect(value.status).toBe('error');
  expect(value.retryAfter.getTime() - Date.now()).toBeGreaterThan(890000);
  expect(value.key).not.toContain('address');
});
