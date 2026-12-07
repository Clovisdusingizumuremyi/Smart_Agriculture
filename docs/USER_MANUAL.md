# User Manual – Smart Agriculture (v2)

## Getting started
1. Open the application: the **home page** explains the platform. Use **Sign Up** to create an account or **Sign In** if you have one.
2. **Sign Up** is for **Farmers** and **Buyers**: choose your account type, fill in name (or business name), e-mail, phone, location and password.
3. **Sign In** with your e-mail **or phone number**. Tick **Remember me** to stay signed in for 30 days on your own device.
4. You are taken to your own area: farmers to `/farmer/dashboard`, buyers to `/buyer/dashboard`, administrators to `/admin/dashboard`. Pages of other roles are not accessible.

## Farmer
| Task | Where | How |
|---|---|---|
| Register farms & fields | Farms → *New farm*; open a farm → *Add field* | Location, size, optional GPS (needed for weather) and on-site manager name/phone |
| Record farm workers | Farms → open farm → **Farm staff** → *Add worker* | Name, phone, position, wage – no account needed |
| Assign & follow tasks | Tasks & Workers → *New task* | Pick a worker (or type a name/phone); mark ▶ in progress and ✓ done with notes |
| Crops & growth | Crops & Plantings | Record plantings; activity icon → growth observations |
| Irrigation & soil | Irrigation; Soil Monitoring | Schedules and records; sensors with alerts below the moisture threshold |
| Weather | Weather | Forecast and farming advice per farm |
| Fertilizers & pesticides | Fertilizers & Pesticides | Stock, purchases, applications, low-stock alerts |
| Pests & diseases | Pests & Diseases; AI Disease Detection | Report with photos; the advisory team (admin) replies with guidance. AI results are assistance only |
| Advisory | Advisory | Read crop guides, fertilizer guidance, pest/disease information and seasonal tips |
| Sell | **My Products** → *Add product* (saved as draft) → add up to 5 photos → **Publish**. Use *Availability* to mark Limited / Sold out, *Preview* to see the buyer view; card shows views | Buyers contact you on WhatsApp or e-mail, or order through the platform (Orders → Accept / Reject / Mark delivered) |
| Contact settings | Profile → **Marketplace contact settings** | WhatsApp number, contact e-mail, and whether each is shown to buyers. Shown only on published products |
| Money | Finance, Sales, Reports | Expenses, revenue, marketplace fees and profit |
| Subscription | Subscription | Free plan limits, usage, upgrade to Premium (test payment) |

## Buyer
Top menu: **Home · Marketplace · My Orders · Cart · Notifications · Profile · Logout**.
1. **Marketplace**: search by name, filter by category and location, sort by price; open a product for photos, details and the farmer.
   - **Contact via WhatsApp** opens WhatsApp with a ready message (product name + the quantity you typed).
   - **Contact via Email** opens your e-mail app with the subject "Inquiry About [product]". Agree price, quantity and delivery directly with the farmer.
2. **Add to cart**, then **Cart → Place order** (choose delivery address and payment method). Products from several farmers become separate orders.
3. **My Orders**: when the farmer accepts, click **Pay** (test mode – no real money) or pay cash on delivery. Follow the status until *Completed*. Your purchase history stays here.

## Administrator
| Area | What you can do |
|---|---|
| Dashboard | Users, farmers, buyers, farms, listings, orders, revenue, subscriptions, recent activity |
| Farmers & Buyers | Create users (including other admins), edit, activate/deactivate, **suspend** with a reason, reinstate, delete |
| Registered Farms, Disease Reports | View all farms; review disease reports and give guidance |
| Advisory Content | Write, publish or hide guides (farmers are notified of new articles) |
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
