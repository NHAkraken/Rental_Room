# Room Cambodia - Rental Room Management

Plain HTML + CSS + JavaScript, **Supabase** (database + login), hosted on **Vercel**.

## Roles
| Role | Can do |
|---|---|
| **Owner** | Add rooms, edit rent / deposit / electricity / water prices, assign or remove a renter (by email), see and resolve reports for their rooms |
| **Renter** | **View only**: the room assigned to them (rent, deposit, electricity, water prices). Can **report problems** |
| **Admin** | Manage everything: all users (change roles), all rooms, all reports |

There is **no public sign-up**. The admin creates every owner and renter account on `admin.html`, then copies the login details (email + password) and sends them to the user.

## Setup
1. Create a Supabase project, open **SQL Editor**, paste all of `supabase/schema.sql`, Run.
2. Put your Project URL and anon key in `js/config.js`.
3. In Supabase turn **off** *Authentication → Providers → Email → Allow new users to sign up*.
4. Create the first admin by hand: *Authentication → Users → Add user* (tick Auto Confirm), then:
   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```

## Run locally
Serve **this folder** as the web root (paths are relative):
```bash
npx serve .
# or: python -m http.server 3000
```
Open `/dashboard.html`.

## Flow
1. Renter signs up as *Renter*. Owner signs up as *Owner*, adds a room, enters the renter's email → **Assign renter**.
2. Renter sees price + utility prices and can send a problem report.
3. Owner sees the report and marks it resolved.
