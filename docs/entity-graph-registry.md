# Raptor Entity Graph Registry

Version: 16.08  
Canonical v7 graph pages: 40  
Defined entity nodes: 117  
Relationship edges: 402

## Persistent Entities

- Organization: `https://raptorconsultinggroup.com/#organization`
- WebSite: `https://raptorconsultinggroup.com/#website`
- Person: `https://raptorconsultinggroup.com/about/ricardo-canilao/#person`
- Logo: `https://raptorconsultinggroup.com/#logo`

## Entity Counts

- AboutPage: 1
- Article: 5
- BreadcrumbList: 36
- CollectionPage: 8
- ContactPage: 1
- HowTo: 2
- ImageObject: 1
- ItemList: 6
- Organization: 1
- Person: 1
- ProfilePage: 1
- Service: 24
- WebPage: 29
- WebSite: 1

## Governance

- The two existing Website Optimization campaign URLs use a separate graph and remain outside this v7 registry.
- One canonical ID represents each entity across the site.
- Organization and WebSite definitions are identical wherever embedded.
- The full Person definition lives on Ricardo Canilao’s ProfilePage; other pages reference its ID.
- Service entities use their canonical service URL plus `#service`. Programs within AI Training use their visible same-page anchors.
- Case studies use their canonical URL plus `#article`.
- Page and breadcrumb IDs use `#webpage` and `#breadcrumb`.
- Structured data must describe visible content and must not invent an entity, result, rating, review, or offer.
- Graph validation is required after any URL, navigation, content-role, or schema change.
