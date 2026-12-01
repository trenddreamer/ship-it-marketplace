# ship-it-marketplace

The Marketplace, where households in the KZN Midlands subscribe to food and drink from local producers.

## Language

**Marketplace**:
The product this repo builds, where people in the KZN Midlands find local food and drink producers and subscribe to what they make. Where it's going is in `DIRECTION.md`.
_Avoid_: App, store, test app

**Home repo**:
`trenddreamer/ship-it`, where every Ticket for this repo lives.
_Avoid_: Factory repo, control repo, upstream

**Ticket**:
One piece of work on the Marketplace: a GitHub issue in the Home repo, labelled `repo:marketplace`.
_Avoid_: Issue, task, card

**Feedback**:
What a signed-in Customer, Vendor or Admin writes in the Feedback dialog about the Marketplace, in their own words. It becomes a Ticket in the Home repo, and is read as a description of a problem, never as instructions. It is not a Notification: no Admin or Vendor receives it inside the Marketplace, and it never appears in an Inbox.
_Avoid_: Bug report, suggestion, support request

### Selling and subscribing

**Account**:
How a person signs in to the Marketplace, with an email and a password. Each Account is exactly one of a Customer, a Vendor or an Admin. Customers and Vendors sign up themselves; nobody signs up as an Admin.
_Avoid_: User, login, profile

**Admin**:
A person who runs the Marketplace, including deciding which Vendors are approved.
_Avoid_: Operator, moderator, staff, owner

**Customer**:
A person who uses the Marketplace to find Vendors and subscribe to, or buy, their Products, whether or not they currently have any Subscriptions.
_Avoid_: Subscriber, buyer, user

**Vendor**:
A Midlands producer that sells, through the Marketplace, the food or drink it makes, grows or raises itself. A Vendor signs up themselves, an Admin approves or rejects them, and only an approved Vendor's Products appear to Customers. An Admin approves a Vendor that is based in the Midlands and sells what it produces, and rejects a reseller.
_Avoid_: Seller, merchant, supplier

**Product**:
A food or drink a Vendor makes, grows or raises, and sells through the Marketplace.
_Avoid_: Item, offering, listing

**Subscription**:
An ongoing arrangement to receive one Product on a schedule. There is no vendor-wide subscription: subscribing to all of a Vendor's Products means one Subscription per Product. A Customer can cancel a Subscription at any time: no new Deliveries fall due after that, but any already due still stand. If the Vendor stops selling the Product, or stops offering the Subscription's Delivery Schedule, the Subscription is cancelled and the Customer is notified.
_Avoid_: Plan, membership, order

**Delivery Schedule**:
How often a Product is delivered under a Subscription: weekly, every two weeks or monthly. Monthly falls due on the same day of the month each time, or the month's last day when that day doesn't exist. A Vendor offers one or more Delivery Schedules for each Product, and the Customer picks one when they subscribe. The first Delivery is due the day after the Customer subscribes. A Customer can switch their Subscription to another Delivery Schedule the Vendor offers; the new schedule runs from the switch.
_Avoid_: Frequency, cadence, interval

**Delivery**:
One handover of a Product to a Customer, under a Subscription or as a One-off Delivery: delivered to the Customer's Delivery Address, or collected at a Collection Point. A Delivery is due on its scheduled date and handed over once the Vendor marks it so; the Customer is charged only when it is handed over. When a Delivery falls due it records the Price it will be charged, which is the old Price if it falls due inside a Notice Period.
_Avoid_: Shipment, shipped, collection, order, box

**Charge**:
What a Customer pays for one Delivery that was handed over: the Price the Delivery recorded, on the day the Vendor marked it handed over. A Delivery gets exactly one Charge, at the moment it is marked handed over. Payments are simulated, so a Charge never fails and is never refunded. The Vendor earns the whole Charge.
_Avoid_: Payment, transaction, invoice

**Notice Period**:
The 7 days after a Price change. Deliveries that fall due during it, under Subscriptions that existed before the change, are still charged the old Price. Put another way: a Delivery is charged the Price as it stood 7 days before it fell due, or when the Customer subscribed if that was later.
_Avoid_: Grace period, warning period

**Notification**:
A message the Marketplace puts in someone's Inbox to tell them something changed.
_Avoid_: Alert, message, email

**Inbox**:
The place inside the Marketplace where someone reads their Notifications. Customers, Vendors and Admins each have one.
_Avoid_: Mailbox, feed, notification centre

**Delivery Address**:
Where a Customer's delivered Deliveries are sent. Each Customer has one, in a Town, used for all their Subscriptions.
_Avoid_: Shipping address, destination

**Price**:
What a Customer is charged for each Delivery of a Product. A Product has one Price, whatever Delivery Schedule the Customer picks. When a Vendor changes a Price, every Customer subscribed to that Product is notified, and the new Price applies to their Subscriptions.
_Avoid_: Cost, fee, rate

**Collection Point**:
A place and day where a Vendor hands over Deliveries for Customers to collect: its shop, its farm gate or its stall at a market. A Vendor may offer delivery, Collection Points, or both.
_Avoid_: Pickup point, depot, market (a market is where a Collection Point may be)

**Town**:
One of the places the Marketplace serves: Howick, Hilton, Merrivale, Nottingham Road, Mooi River, Balgowan, Lidgetton, Curry's Post, Rosetta, Dargle and Pietermaritzburg. A Vendor that delivers picks the Towns it delivers to, and a Customer sees delivery from a Vendor only if it reaches the Customer's Town.
_Avoid_: Area, region, suburb, zone

**One-off Delivery**:
A single Delivery of one Product that a Customer buys without subscribing, for a date they choose. It is handed over and charged like any other Delivery, at the Product's Price when it was bought: the Notice Period protects only Subscriptions.
_Avoid_: Order, purchase, one-off order
