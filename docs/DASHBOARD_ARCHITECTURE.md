# dashboard architecture

GlassDashboard owns routing, selected example, search and theme. Companion is keyed by profile, remains mounted while changing screens and composes the summary, actions and evidence. DashboardGuide retains goal shortcuts, budget sliders and deep links. ReportCenter remains the authenticated write boundary. FinancialCoach, Guardian and PlanningBoard reuse their existing domain APIs. Demo state is memory-only. Ownership and report selection still run on the server for /dashboard.
