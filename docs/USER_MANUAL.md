# User Manual – Smart Agriculture (v4)

## Getting started
1. Open the application: the **home page** explains the platform. Use **Sign Up** to create an account or **Sign In** if you have one.
2. **Sign Up** is for **Farmers** and **Buyers**: choose your account type, fill in name (or business name), e-mail, phone, location and password.
3. **Sign In** with your e-mail **or phone number**. Tick **Remember me** to stay signed in for 30 days on your own device.
4. You are taken to your own area: farmers to `/farmer/dashboard`, buyers to `/buyer/dashboard`, administrators to `/admin/dashboard`. Pages of other roles are not accessible.

## Farmer
| Task | Where | How |
|---|---|---|
| Register farms & fields | Farms → *New farm*; open a farm → *Add field* | Location, size, optional GPS (needed for weather) and on-site manager name/phone |
| Crops & growth | Crops & Plantings | Record plantings; activity icon → growth observations |
| **Profit or loss of a crop** | Crops & Plantings → wallet icon **Costs & profit** | Shows every cost from planting to harvest and every sale. Fertilizer/pesticide applied to the crop and irrigation costs are added automatically; use **Record cost** for seeds, labour, transport, equipment… and **Record sale** for direct sales. The card shows **Profit** or **Loss**, and *Cost per kg* tells you the minimum selling price |
| Irrigation & soil | Irrigation; Soil Monitoring | Schedules and records; sensors with alerts below the moisture threshold |
| Weather | Weather | Forecast and farming advice per farm |
| Fertilizers & pesticides | Fertilizers & Pesticides | Stock, purchases, applications, low-stock alerts |
| Pests & diseases | Pests & Diseases; AI Disease Detection | Report with photos; the advisory team (admin) replies with guidance. AI results are assistance only |
| Advisory | Advisory | Read crop guides, fertilizer guidance, pest/disease information and seasonal tips |
| Sell | **My Products** → *Add product* (saved as draft) → add up to 5 photos → **Publish**. Use *Availability* to mark Limited / Sold out, *Preview* to see the buyer view; card shows views | Buyers contact you on WhatsApp or e-mail, or order through the platform (Orders → Accept / Reject / Mark delivered) |
| Contact settings | Profile → **Marketplace contact settings** | WhatsApp number, contact e-mail, and whether each is shown to buyers. Shown only on published products |
| Money | Finance, Sales, Reports | Expenses, revenue, marketplace fees and profit. Finance shows **Profit / Loss** with “How it is calculated” and a **Profit or loss by crop** table. When recording an expense or a sale you can choose the crop it belongs to |
| Buyers' carts | Dashboard banner; My Products → **Products in buyers' carts** | See which buyers added your products to their cart (you are also notified). It is not an order yet: wait for the order or contact the buyer |
| Subscription | Subscription | Free plan limits, usage, upgrade to Premium (test payment) |

## Language
Use the **EN / RW / FR** switch in the top bar (also on the home page). English is the default; if your browser prefers Kinyarwanda or French, a banner suggests switching. Your choice is saved on your account and follows you on every device. Advisory articles are shown in your language when the administrator has written a translation, otherwise in English.

## Buyer
Top menu: **Home · Marketplace · My Orders · Cart · Notifications · Profile · Logout**.
1. **Marketplace**: search by name, filter by category and location, sort by price; open a product for photos, details and the farmer.
   - **Contact via WhatsApp** opens WhatsApp with a ready message (product name + the quantity you typed).
   - **Contact via Email** opens your e-mail app with the subject "Inquiry About [product]". Agree price, quantity and delivery directly with the farmer.
2. **Add to cart** (your cart is saved on your account; the farmer can see that the product is in a cart), then **Cart → Place order** (choose delivery address and payment method). Products from several farmers become separate orders.
3. **My Orders**: when the farmer accepts, click **Pay** (test mode – no real money) or pay cash on delivery. Follow the status until *Completed*. Your purchase history stays here.

## Administrator
| Area | What you can do |
|---|---|
| Dashboard | Users, farmers, buyers, farms, listings, orders, revenue, subscriptions, recent activity |
| Farmers & Buyers | Create users (including other admins), edit, activate/deactivate, **suspend** with a reason, reinstate, delete |
| Registered Farms, Disease Reports | View all farms; review disease reports and give guidance |
| Advisory Content | Write, publish or hide guides (farmers are notified of new articles). Fill the optional Kinyarwanda and French fields so farmers read the article in their language |
| Products, Orders | Hide inappropriate listings; follow all orders, payments and commissions |
| Subscriptions & Payments | Revenue from Premium and commissions; payment and subscription lists |
| Settings | Commission %, Premium price, Free-plan limits |
| Security & Activity | Audit log: logins, failed logins, changes |

## Troubleshooting
| Message | Meaning / fix |
|---|---|
| “Cannot reach the server” | Backend not running |
| “This account is suspended” | Contact the administrator |
| “The Free plan allows …” | Upgrade to Premium on the Subscription page, or remove/hide older records |
| “You can pay once the farmer has accepted the order” | Wait for the farmer to accept |
| “AI service is offline” | Start the AI service |
