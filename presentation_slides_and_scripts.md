# CSCE 331 Mid-Project Presentation — Slides & Spoken Scripts

**Presenter:** Joshua Holmes  
**Team:** Troupe 04 (Bubble Tea POS)  
**Assigned Slides:** Slide 9 (Personal Slide), Slides 15–18 (Tech Stack), Slides 31–33 (Above-and-Beyond Features)  
**Formatting:** Plain copy-pasteable text (no blockquotes or word count tags), strictly adhering to the 7x7 rule.

---

## Quick Reference / Table of Contents
1. [Slide 9: Backend Dev: Joshua Holmes](#slide-9-backend-dev-joshua-holmes)
2. [Slide 15: TECH STACK](#slide-15-tech-stack)
3. [Slide 16: Frontend Development](#slide-16-frontend-development)
4. [Slide 17: Backend Development](#slide-17-backend-development)
5. [Slide 18: Full Stack Development](#slide-18-full-stack-development)
6. [Slide 31: ABOVE-AND-BEYOND FEATURES](#slide-31-above-and-beyond-features)
7. [Slide 32: 1st Beyond Feature — Mobile Ordering & Phone Simulator](#slide-32-1st-beyond-feature--mobile-ordering--phone-simulator)
8. [Slide 33: 2nd Beyond Feature — "Find Me a Drink" Recommendation System](#slide-33-2nd-beyond-feature--find-me-a-drink-recommendation-system)

---

## Slide 9: Backend Dev: Joshua Holmes

### Slide Text to Copy
**Slide Title:**
Backend Dev: Joshua Holmes

**Dedicated Role Responsibilities:**
- Mobile customer ordering and phone simulator
- Central portal hub and navigation routing

**Shared Role Responsibilities:**
- Universal accessible navigation header
- PostgreSQL order integration and authentication

**Image Suggestion:**
Photo of Joshua Holmes + Screenshot of Phone Simulator and Portal Hub

### Spoken Script (~35 seconds)
"Hi everyone, I'm Joshua Holmes. On Team 4, my dedicated focus was building our mobile customer ordering interface and the interactive desktop phone simulator, along with the central portal hub that routes between all five system roles. On the shared side, I helped build our universal accessible navigation bar with font scaling and contrast toggles, and worked on connecting orders to our PostgreSQL database and setting up authentication."

---

## Slide 15: TECH STACK

### Slide Text to Copy
**Slide Title:**
TECH STACK

**Overview:**
- PERN stack: PostgreSQL, Express, React, Node.js
- Responsive web design across all devices
- Centralized relational database management
- Hosted monolithic deployment on Render

### Spoken Script (~25 seconds)
"Now, let's look at our Tech Stack. We chose the PERN stack—PostgreSQL, Express, React, and Node.js—deployed as a single monolithic service on Render. This allowed us to build a responsive, cohesive system supporting all five application roles. Over the next three slides, I'll cover our frontend, backend, and full stack workflow."

---

## Slide 16: Frontend Development

### Slide Text to Copy
**Slide Title:**
Frontend Development

**Summary Points:**
- React 18 single page application
- Vite for build bundling
- CSS custom properties for styling
- Responsive Grid and Flexbox layouts
- React Router for page navigation
- WCAG 2.1 accessibility controls

**Image Suggestion:**
Composite screenshot showing Cashier, Kiosk, and Mobile Ordering views with the shared topbar.

### Spoken Script (~45 seconds)
"For our frontend, we built a single page application using React 18 and Vite. Vite handles our build bundling and keeps development fast. We created a unified design system using CSS custom properties matching our team's color palette, with responsive Grid and Flexbox layouts that work on mobile and desktop screens. We use React Router for navigation across all views. Accessibility is built directly into our topbar, featuring font-size scaling up to 175%, high-contrast mode, and WCAG 2.1 compliance."

---

## Slide 17: Backend Development

### Slide Text to Copy
**Slide Title:**
Backend Development

**Summary Points:**
- Node.js runtime with Express REST API
- PostgreSQL relational database
- Connection pooling for database queries
- Transactional order processing and inventory deduction
- Express sessions for user state
- Passport.js GitHub OAuth authentication

**Image / Diagram Resources:**
- Interactive Diagram & 1-Click PNG Exporter: [backend_database_erd.html](file:///home/joshua/school/csce331/project-3-slides/backend_database_erd.html)
- Vector SVG File: [backend_database_erd.svg](file:///home/joshua/school/csce331/project-3-slides/backend_database_erd.svg)
- Mermaid Live Editor: Paste code at https://mermaid.live to download PNG/SVG:
```mermaid
erDiagram
    Employees ||--o{ Order_History : "places"
    Order_History ||--|{ Orders_Products : "contains"
    Products ||--o{ Orders_Products : "ordered_in"
    Order_History ||--o{ Add_Ins : "includes"
    Items ||--o{ Add_Ins : "added_as"
    Products ||--|{ Products_Items : "composed_of"
    Items ||--o{ Products_Items : "constituent_of"
    Items ||--|| Inventory : "tracked_in"

    Employees {
        int Employee_ID PK
        text Employee_Name
        boolean Is_Manager
        text Password
    }
    Order_History {
        int Order_ID PK
        int Employee_ID FK
        decimal Total_Price
        text Customer_Name
        timestamp Date_Time
    }
    Orders_Products {
        int Order_ID FK
        text Product_Name FK
    }
    Products {
        text Product_Name PK
        decimal Price
    }
    Add_Ins {
        int Order_ID FK
        text Item_Name FK
    }
    Products_Items {
        text Item_Name PK_FK
        text Product_Name PK_FK
    }
    Items {
        text Item_Name PK
        decimal Price
        boolean Is_Addable
    }
    Inventory {
        text Item_Name PK_FK
        int Amount
    }
```
- Web Antigravity Prompt (Slide 17):
`A clean, high-resolution Entity-Relationship Diagram (ERD) of a relational database on a dark slate background (#0f172a), 16:9 presentation aspect ratio. Eight organized relational database table cards with glowing borders and headers in blue, green, and amber: Employees, Order_History, Orders_Products, Products, Products_Items, Items, Add_Ins, and Inventory. Each table clearly displays column names, data types, and distinct badges for Primary Keys (PK in gold) and Foreign Keys (FK in cyan). Clean directional connector lines with crow's foot notation and 1 to N cardinality indicators link the entities. Crisp presentation graphic, professional software engineering design, minimalist vector aesthetic.`

### Spoken Script (~45 seconds)
"On the backend, we run Node.js with an Express REST API connected to a PostgreSQL database. We use connection pooling through the pg library to handle concurrent requests efficiently. When an order is placed, it runs as a transaction that saves the order and automatically updates inventory stock levels based on drink recipes. For authentication, we use Passport.js with GitHub OAuth and Express sessions to secure staff roles and route access."

---

## Slide 18: Full Stack Development

### Slide Text to Copy
**Slide Title:**
Full Stack Development

**Summary Points:**
- Monolithic deployment on Render
- Automated CI/CD pipeline from GitHub
- Shared environment variable configuration
- GitHub OAuth and OpenWeather API integrations
- Git branching and pull request reviews
- Jira Scrum sprint tracking

**Image / Diagram Resources:**
- Interactive Diagram & 1-Click PNG Exporter: [tech_stack_relational_diagram.html](file:///home/joshua/school/csce331/project-3-slides/tech_stack_relational_diagram.html)
- Vector SVG File: [tech_stack_relational_diagram.svg](file:///home/joshua/school/csce331/project-3-slides/tech_stack_relational_diagram.svg)
- Web Antigravity Prompt (Slide 18):
`A clean, high-resolution software architecture diagram of a full-stack web application on a modern dark slate background (#0f172a), 16:9 aspect ratio. The diagram displays three prominent vertical tier cards with glowing outlines: 1) Frontend Client Tier featuring cyan React 18 logo and purple Vite logo; 2) Backend Server Tier featuring green Node.js and dark Express.js logos with REST API arrows; 3) Database Tier featuring blue PostgreSQL elephant logo with data tables. Clear directional glowing arrows show HTTPS requests and SQL queries between tiers. Across the bottom are three infrastructure cards: Render cloud platform, GitHub version control with Jira Scrum, and third-party badges for GitHub OAuth and OpenWeather API. Presentation slide ready, sharp text labels, minimalist tech aesthetic, vector style.`

### Spoken Script (~45 seconds)
"For our full stack, we deployed the entire app as a monolith on Render, with Express serving our React frontend build and backend endpoints together. Pushing to GitHub main automatically triggers builds and deploys. We integrated external APIs for GitHub OAuth login and OpenWeather data for weather-based drink promotions. Throughout development, our team followed Agile Scrum, tracking user stories in Jira, working on feature branches, and reviewing pull requests before merging."

---

## Slide 31: ABOVE-AND-BEYOND FEATURES

### Slide Text to Copy
**Slide Title:**
ABOVE-AND-BEYOND FEATURES

**Overview:**
- Extends beyond core POS requirements
- Mobile-friendly customer ordering and accounts
- Embedded phone simulator for desktop testing
- Adaptive drink recommendation quiz with feedback

### Spoken Script (~25 seconds)
"Next, I'll present our Above-and-Beyond Features. Beyond the standard cashier, kiosk, kitchen, and manager views, we wanted to expand the customer experience. We built two major beyond features: first, a mobile ordering system with customer accounts and an interactive desktop phone simulator; and second, 'Find Me a Drink,' an adaptive recommendation quiz with a rating feedback loop."

---

## Slide 32: 1st Beyond Feature — Mobile Ordering & Phone Simulator

### Slide Text to Copy
**Slide Title:**
Mobile Ordering & Phone Simulator

**Descriptive Points:**
- Responsive mobile customer ordering interface
- Interactive iPhone 16 desktop simulator
- Customer accounts and order history
- Drink customization and ingredient omissions
- Live order sync to kitchen display

**Extension Beyond Requirements:**
- Expands beyond in-store kiosks to mobile
- Adds customer accounts and phone simulator

**Image Suggestion:**
Screenshot of the desktop Phone Simulator displaying an iPhone 16 view with drink customization and cart drawer.

### Spoken Script (~60 seconds)
"Our first beyond feature is our Mobile Customer Ordering and Account System, tracked as PB-15. Standard POS projects only cover in-store kiosks or cashier stations. We expanded this into mobile ordering, allowing customers to create accounts, customize drinks, omit ingredients, and view past orders. To make testing easy on desktop screens without needing a phone, we built an interactive iPhone 16 simulator directly into the web app. When a customer places an order, it saves to our PostgreSQL database and immediately shows up on the kitchen display."

---

## Slide 33: 2nd Beyond Feature — "Find Me a Drink" Recommendation System

### Slide Text to Copy
**Slide Title:**
"Find Me a Drink" Recommendation System

**Descriptive Points:**
- Interactive customer preference quiz
- Algorithmic matching against drink menu
- Top personalized drink recommendations
- One-click ordering with pre-selected options
- Post-order 5-star rating feedback loop
- Stored feedback refines future recommendations

**Extension Beyond Requirements:**
- Replaces static menus with personalized suggestions
- Uses customer ratings to improve recommendations

**Image Suggestion:**
Diagram or screenshot of the quiz questions leading to recommended drink cards and the star rating prompt.

### Spoken Script (~60 seconds)
"Our second beyond feature is 'Find Me a Drink,' an adaptive recommendation system with a feedback loop, tracked as PB-16. Bubble tea menus can be overwhelming for new customers, so we created a quick 4-question quiz covering flavor, sweetness, caffeine, and temperature preferences. The system matches those answers against drink traits in our database and recommends the top drinks. Customers can add the recommended drink straight to their cart with their preferences already selected. After ordering, customers can rate their drink from 1 to 5 stars, which saves to our database to help refine future suggestions."
