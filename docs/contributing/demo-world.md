# Demo world

Docs demos, examples and showcases are screens from one fictional product.
Reuse its names, data and status words so a reader who moves from the landing
page to a component page to a showcase stays in the same app. Pick from this
page before inventing a new company, record or status.

## The product

**Tideline** is a developer platform. Teams ship services through release
channels, watch API traffic, roll back within a window, fail over between
regions and pay for it all from a workspace billing page.

The people who use it are the engineers and operators on a customer's team.
The billing screens are seen by the customer's finance contact.

## Customers

Customers are workspaces on Tideline. Use these names, in this order of
preference, and give each a billing contact at an `.example` address:

| Customer         | Billing contact             |
| ---------------- | --------------------------- |
| Northstar Studio | `billing@northstar.example` |
| Fieldwork Labs   | `billing@fieldwork.example` |
| Canopy Digital   | `accounts@canopy.example`   |
| Harbor & Co.     | `billing@harbor.example`    |
| Summit Supply    | `accounts@summit.example`   |
| Lumen Works      | `accounts@lumen.example`    |
| Juniper Systems  | `billing@juniper.example`   |
| Meridian Design  | `accounts@meridian.example` |
| Arcade Creative  | `billing@arcade.example`    |
| Atlas Research   | `accounts@atlas.example`    |

When a table needs to show how it handles very short or very long names, add
these after the ten above:

| Customer                                  | Billing contact               |
| ----------------------------------------- | ----------------------------- |
| Fenlark                                   | `billing@fenlark.example`     |
| Oriel                                     | `accounts@oriel.example`      |
| Brightwater Analytics Cooperative         | `billing@brightwater.example` |
| Saltmarsh Field Instruments International | `accounts@saltmarsh.example`  |

Don't borrow companies from films, TV or real brands.

## Entities

- **Workspace.** One customer's account. It owns projects, members and
  billing.
- **Project.** A service the workspace deploys, such as `checkout-api` or
  `edge-gateway`.
- **Deployment.** One release of a project to a channel (`production`,
  `staging`, `preview`) in a region, such as `us-east` or `eu-west`.
- **Invoice.** A monthly bill for a workspace. Ids look like `INV-1048`,
  counting up over time. Amounts are US dollars; store cents or a number and
  format for display.

## Status words

Use these words exactly, in sentence case, in data, badges, filters and
messages. Where a URL or API needs a value, use the lowercase hyphenated form
(`past-due`) and show the word.

### Invoices

| Status   | Meaning                              | Badge tone |
| -------- | ------------------------------------ | ---------- |
| Draft    | Not sent to the customer yet.        | `neutral`  |
| Open     | Sent and not yet due.                | `neutral`  |
| Paid     | Settled in full.                     | `success`  |
| Past due | Sent and unpaid after its due date.  | `danger`   |
| Refunded | Paid, then returned to the customer. | `warning`  |

Don't use Overdue, Due, Issued or Unpaid as statuses. "Issued" is the date an
invoice was sent, not a status.

### Deployments

| Status      | Meaning                                | Badge tone |
| ----------- | -------------------------------------- | ---------- |
| Queued      | Waiting for a build runner.            | `neutral`  |
| Building    | Build or rollout in progress.          | `accent`   |
| Live        | Serving traffic on its channel.        | `success`  |
| Failed      | Build or health check failed.          | `danger`   |
| Rolled back | Replaced by the previous live release. | `warning`  |

## Where the data lives

The billing showcase keeps its invoices and formatters in
`apps/docs/showcases/billing-ops/invoices.ts`. Examples under `examples/` are
copied into apps, so each keeps its rows inline rather than importing a
shared fixture; match the customers and status words above instead. Tests
for library internals can use any data.
