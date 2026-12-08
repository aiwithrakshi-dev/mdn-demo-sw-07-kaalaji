/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { Suspense, lazy, type ReactNode } from "react";
import { Route, Switch, useLocation } from "wouter";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { useSession } from "./components/shells";
import { Button, Credit, LinkButton, SafetyNotice, Skeleton } from "./components/kj";
import { NotFoundPage } from "./pages/public/Auth";

const Landing = lazy(() => import("./pages/public/Landing"));
const PhoneSimulator = lazy(() => import("./pages/public/PhoneSimulator"));
const Today = lazy(() => import("./pages/app/Today"));
const Alerts = lazy(() => import("./pages/app/Alerts"));
const Medicines = lazy(() => import("./pages/app/Medicines"));
const Needs = lazy(() => import("./pages/app/Needs"));
const Messages = lazy(() => import("./pages/app/Messages"));
const FamilyPage = lazy(() => import("./pages/app/Family"));
const SettingsPage = lazy(() => import("./pages/app/Settings"));
const VendorPortal = lazy(() => import("./pages/vendor/VendorPortal"));

const CheckinsList = lazy(() => import("./pages/app/Checkins").then((m) => ({ default: m.default })));
const CheckinDetailPage = lazy(() => import("./pages/app/Checkins").then((m) => ({ default: m.CheckinDetail })));
const ReportsList = lazy(() => import("./pages/app/Reports").then((m) => ({ default: m.default })));
const ReportDetailPage = lazy(() => import("./pages/app/Reports").then((m) => ({ default: m.ReportDetail })));
const AboutPage = lazy(() => import("./pages/app/Settings").then((m) => ({ default: m.About })));

const QueuesPage = lazy(() => import("./pages/console/Console").then((m) => ({ default: m.Queues })));
const FamiliesPage = lazy(() => import("./pages/console/Console").then((m) => ({ default: m.Families })));
const FamilyDetailPage = lazy(() => import("./pages/console/Console").then((m) => ({ default: m.FamilyDetail })));
const SeniorDetailPage = lazy(() => import("./pages/console/Console").then((m) => ({ default: m.SeniorDetail })));
const CallsPage = lazy(() => import("./pages/console/Console").then((m) => ({ default: m.Calls })));
const VendorsPage = lazy(() => import("./pages/console/ConsoleMore").then((m) => ({ default: m.Vendors })));
const BookingsPage = lazy(() => import("./pages/console/ConsoleMore").then((m) => ({ default: m.Bookings })));
const ConsoleReportsPage = lazy(() => import("./pages/console/ConsoleMore").then((m) => ({ default: m.ConsoleReports })));
const ActivityPage = lazy(() => import("./pages/console/ConsoleMore").then((m) => ({ default: m.ActivityPage })));
const ConsoleSettingsPage = lazy(() => import("./pages/console/ConsoleMore").then((m) => ({ default: m.ConsoleSettings })));
const DesignSystemPage = lazy(() => import("./pages/console/ConsoleMore").then((m) => ({ default: m.DesignSystem })));
const ConsoleAboutPage = lazy(() => import("./pages/console/ConsoleMore").then((m) => ({ default: m.ConsoleAbout })));

const AdminOverviewPage = lazy(() => import("./pages/admin/Admin").then((m) => ({ default: m.AdminOverview })));
const AdminPlansPage = lazy(() => import("./pages/admin/Admin").then((m) => ({ default: m.AdminPlans })));
const AdminScriptsPage = lazy(() => import("./pages/admin/Admin").then((m) => ({ default: m.AdminScripts })));
const AdminCoordinatorsPage = lazy(() => import("./pages/admin/Admin").then((m) => ({ default: m.AdminCoordinators })));
const AdminWatermarkPage = lazy(() => import("./pages/admin/Admin").then((m) => ({ default: m.AdminWatermark })));
const AdminSystemPage = lazy(() => import("./pages/admin/Admin").then((m) => ({ default: m.AdminSystem })));

const HowCallsWorkPage = lazy(() => import("./pages/public/Info").then((m) => ({ default: m.HowCallsWork })));
const SafetyPage = lazy(() => import("./pages/public/Info").then((m) => ({ default: m.SafetyPage })));
const GuidesPage = lazy(() => import("./pages/public/Info").then((m) => ({ default: m.GuidesPage })));
const PrivacyPage = lazy(() => import("./pages/public/Info").then((m) => ({ default: m.PrivacyPage })));
const TermsPage = lazy(() => import("./pages/public/Info").then((m) => ({ default: m.TermsPage })));
const CreditsPage = lazy(() => import("./pages/public/Info").then((m) => ({ default: m.CreditsPage })));

const LoginPage = lazy(() => import("./pages/public/Auth").then((m) => ({ default: m.Login })));
const SignupPage = lazy(() => import("./pages/public/Auth").then((m) => ({ default: m.Signup })));
const ForgotPage = lazy(() => import("./pages/public/Auth").then((m) => ({ default: m.Forgot })));
const ResetPasswordPage = lazy(() => import("./pages/public/Auth").then((m) => ({ default: m.ResetPassword })));
const InvitePage = lazy(() => import("./pages/public/Auth").then((m) => ({ default: m.Invite })));

function PageFallback() {
  return (
    <div className="min-h-screen bg-bg p-6">
      <div className="mx-auto max-w-5xl space-y-4">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-64 w-full" />
      </div>
    </div>
  );
}

function Require({ roles, children }: { roles: string[]; children: ReactNode }) {
  const { user, isLoading } = useSession();
  const [loc] = useLocation();
  if (isLoading) return <PageFallback />;
  if (!user) {
    window.location.replace(`/login?next=${encodeURIComponent(loc)}`);
    return <PageFallback />;
  }
  if (!roles.includes(user.platformRole)) {
    const home = user.platformRole === "vendor" ? "/vendor" : user.platformRole === "family" ? "/app" : user.platformRole === "admin" ? "/admin" : "/console";
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-4 text-center">
        <p className="eyebrow text-primary">Wrong door</p>
        <h1 className="type-h1 mt-2 text-ink">This area is for a different role.</h1>
        <p className="type-body mt-2 max-w-md text-ink-2">You are signed in as {user.name} ({user.platformRole.replace("_", " ")}). Your own workspace is one click away.</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3"><LinkButton href={home}>Go to my workspace</LinkButton><Button variant="secondary" onClick={() => { window.location.href = "/login"; }}>Sign in as someone else</Button></div>
        <div className="mt-8"><SafetyNotice compact /></div>
        <div className="mt-4"><Credit /></div>
      </div>
    );
  }
  return <>{children}</>;
}

function Router() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Switch>
        <Route path="/" component={Landing} />
        <Route path="/how-calls-work" component={HowCallsWorkPage} />
        <Route path="/safety" component={SafetyPage} />
        <Route path="/guides" component={GuidesPage} />
        <Route path="/privacy" component={PrivacyPage} />
        <Route path="/terms" component={TermsPage} />
        <Route path="/credits" component={CreditsPage} />
        <Route path="/login" component={LoginPage} />
        <Route path="/signup" component={SignupPage} />
        <Route path="/forgot-password" component={ForgotPage} />
        <Route path="/reset-password/:token" component={ResetPasswordPage} />
        <Route path="/invite/:token" component={InvitePage} />
        <Route path="/phone/:slug" component={PhoneSimulator} />

        <Route path="/app">{() => <Require roles={["family"]}><Today /></Require>}</Route>
        <Route path="/app/alerts">{() => <Require roles={["family"]}><Alerts /></Require>}</Route>
        <Route path="/app/checkins">{() => <Require roles={["family"]}><CheckinsList /></Require>}</Route>
        <Route path="/app/checkins/:id">{() => <Require roles={["family"]}><CheckinDetailPage /></Require>}</Route>
        <Route path="/app/medicines">{() => <Require roles={["family"]}><Medicines /></Require>}</Route>
        <Route path="/app/needs">{() => <Require roles={["family"]}><Needs /></Require>}</Route>
        <Route path="/app/reports">{() => <Require roles={["family"]}><ReportsList /></Require>}</Route>
        <Route path="/app/reports/:id">{() => <Require roles={["family"]}><ReportDetailPage /></Require>}</Route>
        <Route path="/app/messages">{() => <Require roles={["family"]}><Messages /></Require>}</Route>
        <Route path="/app/family">{() => <Require roles={["family"]}><FamilyPage /></Require>}</Route>
        <Route path="/app/settings">{() => <Require roles={["family"]}><SettingsPage /></Require>}</Route>
        <Route path="/app/about">{() => <Require roles={["family"]}><AboutPage /></Require>}</Route>

        <Route path="/console">{() => <Require roles={["coordinator", "coordinator_lead"]}><QueuesPage /></Require>}</Route>
        <Route path="/console/families">{() => <Require roles={["coordinator", "coordinator_lead"]}><FamiliesPage /></Require>}</Route>
        <Route path="/console/families/:id">{() => <Require roles={["coordinator", "coordinator_lead"]}><FamilyDetailPage /></Require>}</Route>
        <Route path="/console/seniors/:id">{() => <Require roles={["coordinator", "coordinator_lead"]}><SeniorDetailPage /></Require>}</Route>
        <Route path="/console/calls">{() => <Require roles={["coordinator", "coordinator_lead"]}><CallsPage /></Require>}</Route>
        <Route path="/console/vendors">{() => <Require roles={["coordinator", "coordinator_lead"]}><VendorsPage /></Require>}</Route>
        <Route path="/console/bookings">{() => <Require roles={["coordinator", "coordinator_lead"]}><BookingsPage /></Require>}</Route>
        <Route path="/console/reports">{() => <Require roles={["coordinator", "coordinator_lead"]}><ConsoleReportsPage /></Require>}</Route>
        <Route path="/console/activity">{() => <Require roles={["coordinator", "coordinator_lead"]}><ActivityPage /></Require>}</Route>
        <Route path="/console/settings">{() => <Require roles={["coordinator", "coordinator_lead"]}><ConsoleSettingsPage /></Require>}</Route>
        <Route path="/console/design-system">{() => <Require roles={["coordinator", "coordinator_lead"]}><DesignSystemPage /></Require>}</Route>
        <Route path="/console/about">{() => <Require roles={["coordinator", "coordinator_lead"]}><ConsoleAboutPage /></Require>}</Route>

        <Route path="/vendor">{() => <Require roles={["vendor"]}><VendorPortal /></Require>}</Route>

        <Route path="/admin">{() => <Require roles={["admin"]}><AdminOverviewPage /></Require>}</Route>
        <Route path="/admin/plans">{() => <Require roles={["admin"]}><AdminPlansPage /></Require>}</Route>
        <Route path="/admin/scripts">{() => <Require roles={["admin"]}><AdminScriptsPage /></Require>}</Route>
        <Route path="/admin/coordinators">{() => <Require roles={["admin"]}><AdminCoordinatorsPage /></Require>}</Route>
        <Route path="/admin/watermark">{() => <Require roles={["admin"]}><AdminWatermarkPage /></Require>}</Route>
        <Route path="/admin/system">{() => <Require roles={["admin"]}><AdminSystemPage /></Require>}</Route>

        <Route path="/404" component={NotFoundPage} />
        <Route component={NotFoundPage} />
      </Switch>
    </Suspense>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light" switchable>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
