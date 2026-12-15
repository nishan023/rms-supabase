# Aaradhya Restaurant

## API documentation

With `server/.env` configured, start the backend from the repository root.

```sh
cd server
npm ci
npm run dev
```

Open [Swagger UI](http://localhost:5001/api-docs/) to explore the endpoints or [download the OpenAPI JSON](http://localhost:5001/openapi.json) for another API client. If you changed `PORT`, use that port in both links.

- For a read-only check, expand **Service → GET /**, click **Try it out**, then **Execute**.
- For staff endpoints, use **POST /auth/login**, copy the response's `token` and paste it into **Authorize** without the `Bearer` prefix. Clear it in **Authorize** when finished.
- For dine-in checkout, select an available dish from **GET /menu** and look up the table first. Use the current dish ID and checkout version in the **POST /orders** example. Online orders omit both seating headers.

**Try it out sends real requests to the current API server.** Use a test database before submitting an order, taking a payment or changing records. The documentation routes are public. Each API operation keeps its existing access rules.

The [OpenAPI source](server/src/docs/index.ts) is part of the backend. Run `npm run test:docs` in `server` to validate the specification, compare documented operations and access rules with Express, and check the local UI assets. These tests require no running database.

## Table ordering

1. Keep the existing table QR codes. Anyone can browse the menu at `/menu/T1`.
2. The first guest to submit an order on an empty table chooses a private group code of at least four digits. Leading zeros count. Each active code is unique across tables. If another table is using it, choose a different code.
3. Share the code only with this group. Other phones enter it at checkout. The current page remembers it for repeat orders until the guest leaves or reloads. The QR link alone cannot verify physical presence, so anyone with the link can place the first order on an empty table.
4. The code expires two hours after the first order. Adding items never extends the deadline. Payment and cancellation end access immediately. An admin can also go to **Tables & QR codes → T1 → Group code → Invalidate code**. Only the expiry is displayed.
5. After expiry or invalidation, staff can still add items. Guests cannot choose another code for that open bill. This also applies to bills opened by staff or under the previous code system. Close the bill before the next group orders.

Deploy the API and client together over HTTPS. Configure the same strong, private `JWT_SECRET` on every server instance. The server stores a keyed digest and bill-specific state in the existing `tables.qrToken` text field. No migration or QR reprint is needed. Retire old API instances when rolling out this change.

At checkout, `GET /tables/lookup?table=T1` returns a mode of `create`, `join` or `closed`. Guest dine-in requests use `POST /orders` with the private `X-Seating-Code` and the lookup's `checkout.version` in `X-Seating-Version`. Keep both headers out of logs. The version prevents stale carts from opening a new bill. Five incorrect guesses across order and receipt requests trigger a one-minute cooldown, which increases with further failures. Staff orders use the authenticated `POST /admin/orders` route. Online orders omit the physical table code.

Run `npm run test:seating` from `server` with `TEST_DATABASE_URL` pointing to a disposable local PostgreSQL database whose name ends in `_test`. Initialize the schema in that database with Prisma first. The test creates synthetic accounts, tickets and payments, and leaves them in the disposable database.

## Nepali menu

The starter menu includes 36 dishes and drinks across 12 categories. Prices are sample amounts in Nepali rupees. Check the portions, ingredients, dietary labels and prices with the restaurant before going live.

Set `DATABASE_URL` in `server/.env` to the intended PostgreSQL database. The seed uses the existing Prisma tables and needs no migration. With server dependencies installed, run the following from the repository root.

```sh
cd server
npm run seed
```

For a new empty **local** test database only, run `npx prisma db push` before seeding. If a hosted database uses a private certificate authority, configure the provider's trusted CA for Node with `NODE_EXTRA_CA_CERTS` and use `PGSSLMODE=verify-full`.

The seed inserts missing menu rows in one transaction. Stable IDs and normalized names within a category prevent duplicates on repeat runs. Existing prices, names, specials, availability, orders, recipes and stock are preserved. Running it again restores deleted starter dishes.

Edit [the catalog](server/src/menu/catalog.ts) to change starter data, descriptions, portions and category covers. Keep the keys stable. Use **Admin → Menu** to change prices and availability for existing rows. Photos and portions are served through `GET /menu` by matching the starter IDs or dish names. Custom dishes without a match have a neutral icon.

Run `npx tsx --test prisma/catalog.test.ts` from `server` in the full checkout to validate the catalog and photo paths. Serve the updated client and server together. The customer menu is at `/menu`, the table menu at `/menu/:tableId` and staff controls at `/admin/menu`.

See the [photo assets and generation prompts](docs/menu-photography.md).
