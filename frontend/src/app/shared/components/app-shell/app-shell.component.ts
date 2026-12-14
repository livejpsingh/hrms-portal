import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  HostListener,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, firstValueFrom } from 'rxjs';
import { KeycloakAuthService } from '../../../core/auth/keycloak-auth.service';
import { SessionTimeoutService } from '../../../core/auth/session-timeout.service';
import { NotificationStore } from '../../../core/state/notification.store';
import { HrmsRole, UserProfileStore } from '../../../core/state/user-profile.store';
import { HrmsApiService } from '../../../features/hrms-api.service';

interface NavScreenItem {
  id: string;
  route: string;
  title: string;
  roles: HrmsRole[];
  icon: 'home' | 'command' | 'briefcase' | 'shield' | 'check' | 'doc' | 'users' | 'banknote' | 'receipt' | 'clock' | 'settings';
}

const NAV_ITEMS: NavScreenItem[] = [
  {
    id: 'SCR-02',
    route: '/dashboard/user',
    title: 'My Self-Service',
    roles: ['ROLE_EMPLOYEE', 'ROLE_MANAGER', 'ROLE_PRODUCT_MANAGER', 'ROLE_FINANCE', 'ROLE_SUPER_ADMIN', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_HR_OPS', 'ROLE_HR_RECRUITER', 'ROLE_RISK_AUDITOR'],
    icon: 'home',
  },
  {
    id: 'SCR-03',
    route: '/dashboard/admin',
    title: 'Command Center',
    roles: [
      'ROLE_SUPER_ADMIN',
      'ROLE_HR_HEAD',
      'ROLE_VP_HEAD',
      'ROLE_HR_RECRUITER',
      'ROLE_RISK_AUDITOR',
      'ROLE_HR_OPS',
      'ROLE_FINANCE',
      'ROLE_PAYROLL_ADMIN',
    ],
    icon: 'command',
  },
  {
    id: 'SCR-04',
    route: '/recruitment/jds',
    title: 'Job Requisitions & JDs',
    roles: ['ROLE_SUPER_ADMIN', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_HR_RECRUITER', 'ROLE_MANAGER', 'ROLE_PRODUCT_MANAGER'],
    icon: 'briefcase',
  },
  {
    id: 'SCR-05',
    route: '/recruitment/candidates',
    title: 'Candidate ATS & Pre-Onboarding',
    roles: ['ROLE_SUPER_ADMIN', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_HR_RECRUITER'],
    icon: 'users',
  },
  {
    id: 'SCR-06',
    route: '/risk-audit/queue',
    title: 'Risk Audit Queue',
    roles: ['ROLE_SUPER_ADMIN', 'ROLE_HR_HEAD', 'ROLE_RISK_AUDITOR'],
    icon: 'shield',
  },
  {
    id: 'SCR-07',
    route: '/bgv/cases',
    title: 'BGV Verification',
    roles: ['ROLE_SUPER_ADMIN', 'ROLE_HR_HEAD', 'ROLE_RISK_AUDITOR', 'ROLE_HR_OPS', 'ROLE_HR_RECRUITER'],
    icon: 'check',
  },
  {
    id: 'SCR-08',
    route: '/onboarding/documents',
    title: 'Offer & Appointment PDFs',
    roles: ['ROLE_SUPER_ADMIN', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_HR_OPS', 'ROLE_HR_RECRUITER', 'ROLE_EMPLOYEE'],
    icon: 'doc',
  },
  {
    id: 'SCR-09',
    route: '/employees/directory',
    title: 'Employee Directory',
    roles: ['ROLE_SUPER_ADMIN', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_HR_OPS', 'ROLE_MANAGER', 'ROLE_EMPLOYEE'],
    icon: 'users',
  },
  {
    id: 'SCR-10',
    route: '/payroll/console',
    title: 'Payroll Console',
    roles: ['ROLE_SUPER_ADMIN', 'ROLE_HR_HEAD', 'ROLE_FINANCE', 'ROLE_PAYROLL_ADMIN'],
    icon: 'banknote',
  },
  {
    id: 'SCR-11',
    route: '/payroll/my-payslips',
    title: 'My Payslips & Form 16',
    roles: ['ROLE_SUPER_ADMIN', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_FINANCE', 'ROLE_PAYROLL_ADMIN', 'ROLE_MANAGER', 'ROLE_EMPLOYEE'],
    icon: 'receipt',
  },
  {
    id: 'SCR-12',
    route: '/time/timesheets',
    title: 'Timesheets & Leave',
    roles: ['ROLE_SUPER_ADMIN', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_HR_OPS', 'ROLE_MANAGER', 'ROLE_EMPLOYEE'],
    icon: 'clock',
  },
  {
    id: 'SCR-13',
    route: '/offboarding/fnf',
    title: 'Offboarding & FnF',
    roles: ['ROLE_SUPER_ADMIN', 'ROLE_HR_HEAD', 'ROLE_HR_OPS', 'ROLE_FINANCE', 'ROLE_PAYROLL_ADMIN', 'ROLE_EMPLOYEE'],
    icon: 'doc',
  },
  {
    id: 'SCR-14',
    route: '/admin/cache',
    title: 'Redis Cache Policy',
    roles: ['ROLE_SUPER_ADMIN'],
    icon: 'settings',
  },
  {
    id: 'SCR-15',
    route: '/admin/audit-logs',
    title: 'Compliance Audit Logs',
    roles: ['ROLE_SUPER_ADMIN', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_RISK_AUDITOR', 'ROLE_FINANCE'],
    icon: 'shield',
  },
];

const ROLE_OPTIONS: { id: HrmsRole; label: string }[] = [
  { id: 'ROLE_SUPER_ADMIN', label: 'Portal Super Admin' },
  { id: 'ROLE_HR_HEAD', label: 'HR Head' },
  { id: 'ROLE_VP_HEAD', label: 'VP Head' },
  { id: 'ROLE_HR_OPS', label: 'HR Operations' },
  { id: 'ROLE_HR_RECRUITER', label: 'HR Recruiter' },
  { id: 'ROLE_RISK_AUDITOR', label: 'Risk Auditor' },
  { id: 'ROLE_PAYROLL_ADMIN', label: 'Payroll Admin' },
  { id: 'ROLE_FINANCE', label: 'Finance' },
  { id: 'ROLE_MANAGER', label: 'Engineering Manager' },
  { id: 'ROLE_EMPLOYEE', label: 'Software Engineer (Employee)' },
];

const PRESET_AVATARS = [
  { id: 'navy', label: 'Navy', url: 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" rx="40" fill="#1E3A8A"/><circle cx="40" cy="31" r="14" fill="#DBEAFE"/><path d="M16 70c4-14 44-14 48 0" fill="#DBEAFE"/></svg>') },
  { id: 'emerald', label: 'Emerald', url: 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" rx="40" fill="#15803D"/><circle cx="40" cy="31" r="14" fill="#DCFCE7"/><path d="M16 70c4-14 44-14 48 0" fill="#DCFCE7"/></svg>') },
  { id: 'amber', label: 'Amber', url: 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" rx="40" fill="#B45309"/><circle cx="40" cy="31" r="14" fill="#FEF3C7"/><path d="M16 70c4-14 44-14 48 0" fill="#FEF3C7"/></svg>') },
  { id: 'slate', label: 'Slate', url: 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" rx="40" fill="#334155"/><circle cx="40" cy="31" r="14" fill="#F1F5F9"/><path d="M16 70c4-14 44-14 48 0" fill="#F1F5F9"/></svg>') },
];

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-surface flex">
      <!-- Left Icon-Only Sidebar (expandable) -->
      <aside
        [class]="sidebarExpanded() ? 'w-64 fixed inset-y-0 z-40 md:static' : 'w-16'"
        class="bg-white border-r border-slate-200 flex flex-col shrink-0 transition-all duration-150"
      >
        <div class="h-16 px-3 border-b border-slate-200 flex items-center justify-between gap-2">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="h-9 w-9 rounded-lg bg-primary text-white flex items-center justify-center font-bold text-sm shrink-0">
              HR
            </div>
            @if (sidebarExpanded()) {
              <span class="text-sm font-bold text-slate-900 truncate">HRMS Portal</span>
            }
          </div>
          <button
            type="button"
            class="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            [title]="sidebarExpanded() ? 'Collapse sidebar' : 'Expand sidebar'"
            (click)="sidebarExpanded.set(!sidebarExpanded())"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
            </svg>
          </button>
        </div>

        <nav class="flex-1 overflow-y-auto p-2 space-y-1" aria-label="Main navigation">
          @for (item of visibleNavItems(); track item.id) {
            <a
              [routerLink]="item.route"
              routerLinkActive="bg-[#1E3A8A] text-white"
              [title]="item.title"
              [attr.aria-label]="item.title"
              [class]="sidebarExpanded() ? 'px-2.5 py-2 justify-start' : 'h-10 justify-center px-0'"
              class="w-full rounded-lg text-xs font-medium flex items-center gap-2.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            >
              @switch (item.icon) {
                @case ('home') {
                  <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 12l8.954-8.955a1.126 1.126 0 011.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75"/></svg>
                }
                @case ('command') {
                  <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zm0 9.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zm9.75-9.75A2.25 2.25 0 0115.75 3.75H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zm0 9.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z"/></svg>
                }
                @case ('briefcase') {
                  <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 00.75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 00-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0112 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 01-.673-.38m0 0A2.18 2.18 0 013 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 013.413-.387m7.5 0V5.25A2.25 2.25 0 0013.5 3h-3a2.25 2.25 0 00-2.25 2.25v.894m7.5 0a48.667 48.667 0 00-7.5 0"/></svg>
                }
                @case ('shield') {
                  <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"/></svg>
                }
                @case ('check') {
                  <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                }
                @case ('doc') {
                  <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"/></svg>
                }
                @case ('users') {
                  <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z"/></svg>
                }
                @case ('banknote') {
                  <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                }
                @case ('receipt') {
                  <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 14.25l6-6m4.5-3.493V21.75l-3.75-1.5-3.75 1.5-3.75-1.5-3.75 1.5V4.757c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0c1.1.128 1.907 1.077 1.907 2.185z"/></svg>
                }
                @case ('clock') {
                  <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                }
                @case ('settings') {
                  <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 011.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.107 1.204.165.397.505.71.93.78l.893.15c.543.09.94.56.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.893.149c-.425.07-.765.383-.93.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 01-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.397.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 01-.12-1.45l.527-.737c.25-.35.273-.806.108-1.204-.165-.397-.505-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.93-.78.165-.398.143-.854-.108-1.204l-.526-.738a1.125 1.125 0 01.12-1.45l.773-.773a1.125 1.125 0 011.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                }
              }
              @if (sidebarExpanded()) {
                <span class="truncate">{{ item.title }}</span>
              }
            </a>
          }
        </nav>
      </aside>

      <!-- Main Column -->
      <div class="flex-1 flex flex-col min-w-0">
        <!-- Top Header -->
        <header class="min-h-16 bg-white border-b border-slate-200 px-2 md:px-6 flex flex-wrap items-center justify-between gap-2 py-2 shrink-0">
          <div class="flex items-center gap-2 text-sm min-w-0">
            <span class="font-mono px-2 py-0.5 rounded bg-[#DBEAFE] text-[#1E3A8A] text-xs font-semibold shrink-0">
              {{ activeNav()?.id ?? 'HRMS' }}
            </span>
            <span class="text-slate-400 shrink-0">/</span>
            <span class="font-medium text-slate-800 truncate">
              {{ activeNav()?.title ?? 'Workspace' }}
            </span>
          </div>

          <div class="flex items-center gap-1 md:gap-3 max-w-full">
            <!-- Role Switcher (Only for Admin, HR Head, VP Head) -->
            @if (profileStore.canSwitchRoles()) {
              <div class="flex items-center gap-1.5">
                <label for="header-role-select" class="text-xs text-slate-500 hidden md:inline">Role:</label>
                <select
                  id="header-role-select" aria-label="Preview role"
                  class="max-w-[32vw] md:max-w-[200px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
                  [ngModel]="activePreviewValue()"
                  (ngModelChange)="onRoleSwitch($event)"
                >
                  <option value="">My Assigned Roles</option>
                  @for (r of roleOptions; track r.id) {
                    <option [value]="r.id">{{ r.label }}</option>
                  }
                </select>
              </div>
            }

            <!-- Header Notification Bar + Bell -->
            <div id="header-notification-bar" class="relative flex items-center gap-2">
              @if (notifStore.latest(); as latest) {
                <button
                  type="button"
                  class="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200/70 text-xs text-slate-700 max-w-[260px]"
                  (click)="toggleNotifPopover($event)"
                >
                  <span class="w-2 h-2 rounded-full bg-[#15803D] shrink-0"></span>
                  <span class="truncate">{{ latest.title }}</span>
                </button>
              }
              <button
                type="button"
                aria-label="Notifications"
                class="relative p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
                (click)="toggleNotifPopover($event)"
              >
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
                </svg>
                @if (notifStore.unreadCount() > 0) {
                  <span class="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full bg-[#1E3A8A] text-white text-[10px] font-bold leading-none">
                    {{ notifStore.unreadCount() }}
                  </span>
                }
              </button>

              @if (notifPopoverOpen()) {
                <div class="fixed right-2 top-24 max-w-[94vw] md:absolute md:right-0 md:top-12 w-80 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden">
                  <div class="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <span class="text-xs font-bold text-slate-800">Change Notifications</span>
                    <button type="button" class="text-[11px] font-semibold text-[#1E3A8A] hover:underline" (click)="notifStore.markAllRead()">
                      Mark all read
                    </button>
                  </div>
                  <div class="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    @for (n of notifStore.items(); track n.id) {
                      <button
                        type="button"
                        class="w-full text-left p-3 space-y-1 hover:bg-slate-50 transition-colors"
                        (click)="notifStore.markRead(n.id)"
                      >
                        <div class="flex items-center justify-between gap-2">
                          <span class="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                            @if (!n.read) {
                              <span class="w-1.5 h-1.5 rounded-full bg-[#1E3A8A] shrink-0"></span>
                            }
                            {{ n.title }}
                          </span>
                          <span class="text-[10px] text-slate-400">{{ n.timestamp }}</span>
                        </div>
                        <p class="text-xs text-slate-600">{{ n.message }}</p>
                        @if (n.emailDispatched) {
                          <p class="text-[10px] font-mono text-[#15803D]">Email triggered -> {{ n.emailTo }}</p>
                        }
                      </button>
                    } @empty {
                      <div class="p-4 text-center text-xs text-slate-500">
                        No notifications yet.
                      </div>
                    }
                  </div>
                </div>
              }
            </div>

            <!-- Top-Right User Profile Dropdown -->
            <div id="profile-menu-container" class="relative">
              <button
                type="button"
                id="profile-menu-trigger"
                [attr.aria-expanded]="profileMenuOpen()"
                class="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
                (click)="toggleProfileMenu($event)"
              >
                @if (profileStore.profile()?.avatarUrl; as avatar) {
                  <img [src]="avatar" alt="User avatar" class="w-7 h-7 rounded-full object-cover" />
                } @else {
                  <span class="w-7 h-7 rounded-full bg-[#1E3A8A] text-white text-xs font-bold flex items-center justify-center">
                    {{ initials() }}
                  </span>
                }
                <span class="hidden md:inline text-xs font-semibold text-slate-800 max-w-[140px] truncate">
                  {{ profileStore.profile()?.fullName ?? 'Employee' }}
                </span>
                <svg class="w-3.5 h-3.5 text-slate-500" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                </svg>
              </button>

              @if (profileMenuOpen()) {
                <div id="profile-dropdown-menu" class="fixed right-2 top-24 max-w-[94vw] md:absolute md:right-0 md:top-12 w-72 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden">
                  <div class="p-4 bg-slate-50 border-b border-slate-200 flex items-start gap-3">
                    @if (profileStore.profile()?.avatarUrl; as avatar) {
                      <img [src]="avatar" alt="User avatar" class="w-11 h-11 rounded-full object-cover shrink-0" />
                    } @else {
                      <span class="w-11 h-11 rounded-full bg-[#1E3A8A] text-white text-sm font-bold flex items-center justify-center shrink-0">
                        {{ initials() }}
                      </span>
                    }
                    <div class="min-w-0 flex-1">
                      <div class="text-sm font-bold text-slate-900 truncate">{{ profileStore.profile()?.fullName }}</div>
                      <div class="text-xs font-semibold text-[#1E3A8A] truncate">{{ profileStore.roles().join(', ') }}</div>
                      <div class="text-[11px] font-mono text-slate-500 mt-0.5">{{ profileStore.profile()?.employeeId }}</div>
                      <div class="text-[11px] text-slate-600 truncate">{{ profileStore.profile()?.email }}</div>
                      <div class="text-[11px] text-slate-500 truncate mt-0.5">
                        {{ profileStore.profile()?.department }} &bull; {{ profileStore.profile()?.employerEntityName }}
                      </div>
                    </div>
                  </div>

                  <div class="p-1.5 space-y-0.5">
                    <button
                      type="button"
                      class="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100"
                      (click)="openManageAccount()"
                    >
                      Manage Account
                    </button>
                    <button
                      type="button"
                      class="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100"
                      (click)="openChangePhoto()"
                    >
                      Change Photo
                    </button>
                  </div>

                  <div class="border-t border-slate-200 p-1.5">
                    <button
                      type="button"
                      id="btn-sign-out"
                      class="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-[#B91C1C] hover:bg-[#FEE2E2]/60"
                      (click)="onSignOut()"
                    >
                      Sign Out
                    </button>
                  </div>
                </div>
              }
            </div>
          </div>
        </header>

        <!-- Central Content Area with Top Screen Heading -->
        <main class="flex-1 p-2 md:p-6 overflow-y-auto">
          <div class="max-w-7xl mx-auto space-y-5">
            <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <h1 class="text-2xl font-bold text-slate-900">{{ activeNav()?.title ?? 'HRMS Portal' }}</h1>
              <span class="text-xs font-mono text-slate-400">{{ activeNav()?.route ?? '' }}</span>
            </div>
            <router-outlet />
          </div>
        </main>
      </div>
    </div>

    <!-- Manage Account Modal -->
    @if (manageAccountOpen()) {
      <div class="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
        <div class="bg-white rounded-xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
          <div class="px-5 py-3.5 bg-[#1E3A8A] text-white flex items-center justify-between">
            <h2 class="text-sm font-bold">Manage Account</h2>
            <button type="button" class="text-blue-100 hover:text-white text-sm" (click)="manageAccountOpen.set(false)">Close</button>
          </div>
          <div class="p-5 space-y-3">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input [(ngModel)]="editFullName" class="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Department</label>
              <input [(ngModel)]="editDepartment" class="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Designation</label>
              <input [(ngModel)]="editDesignation" class="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
            </div>
            <div class="flex justify-end gap-2 pt-2">
              <button type="button" class="hrms-btn-secondary text-xs" (click)="manageAccountOpen.set(false)">Cancel</button>
              <button type="button" class="hrms-btn-primary text-xs" (click)="saveManageAccount()">Save Changes</button>
            </div>
          </div>
        </div>
      </div>
    }

    <!-- Change Photo Modal -->
    @if (changePhotoOpen()) {
      <div class="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
        <div class="bg-white rounded-xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
          <div class="px-5 py-3.5 bg-[#1E3A8A] text-white flex items-center justify-between">
            <h2 class="text-sm font-bold">Change Profile Photo</h2>
            <button type="button" class="text-blue-100 hover:text-white text-sm" (click)="changePhotoOpen.set(false)">Close</button>
          </div>
          <div class="p-5 space-y-4">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Upload Photo (PNG, JPG, WEBP &le; 2MB)</label>
              <input type="file" accept="image/png,image/jpeg,image/webp" (change)="onAvatarFileSelected($event)" class="text-xs" />
            </div>
            <div>
              <div class="text-xs font-semibold text-slate-700 mb-2">Or select a preset avatar</div>
              <div class="flex items-center gap-3">
                @for (p of presets; track p.id) {
                  <button
                    type="button"
                    class="p-1 rounded-full border-2 transition"
                    [class]="pendingAvatar() === p.url ? 'border-[#1E3A8A]' : 'border-transparent'"
                    (click)="pendingAvatar.set(p.url)"
                  >
                    <img [src]="p.url" [alt]="p.label" class="w-10 h-10 rounded-full" />
                  </button>
                }
              </div>
            </div>
            <div class="flex justify-end gap-2 pt-2">
              <button type="button" class="hrms-btn-secondary text-xs" (click)="changePhotoOpen.set(false)">Cancel</button>
              <button type="button" class="hrms-btn-primary text-xs" (click)="saveAvatar()">Apply Photo</button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class AppShellComponent implements OnInit {
  readonly profileStore = inject(UserProfileStore);
  readonly notifStore = inject(NotificationStore);
  private readonly authService = inject(KeycloakAuthService);
  private readonly sessionTimeout = inject(SessionTimeoutService);
  private readonly api = inject(HrmsApiService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly roleOptions = ROLE_OPTIONS;
  readonly presets = PRESET_AVATARS;

  readonly sidebarExpanded = signal(false);
  readonly profileMenuOpen = signal(false);
  readonly notifPopoverOpen = signal(false);
  readonly manageAccountOpen = signal(false);
  readonly changePhotoOpen = signal(false);
  readonly pendingAvatar = signal<string | undefined>(undefined);
  readonly currentUrl = signal(this.router.url);

  editFullName = '';
  editDepartment = '';
  editDesignation = '';

  readonly visibleNavItems = computed(() =>
    NAV_ITEMS.filter((item) => this.profileStore.hasRole(item.roles))
  );

  readonly activeNav = computed<NavScreenItem | null>(() => {
    const url = this.currentUrl();
    if (url.startsWith('/admin/ops')) {
      return {
        id: 'SCR-14 / SCR-15',
        route: '/admin/ops',
        title: 'Cache & Audit Operations',
        roles: ['ROLE_SUPER_ADMIN', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_RISK_AUDITOR', 'ROLE_FINANCE'],
        icon: 'settings',
      };
    }
    const list = this.visibleNavItems();
    return NAV_ITEMS.find((item) => url.startsWith(item.route)) ?? (list.length > 0 ? list[0] : null);
  });

  readonly activePreviewValue = computed(() => this.profileStore.previewRole() ?? '');

  readonly initials = computed(() => {
    const name = this.profileStore.profile()?.fullName ?? 'HR';
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  });

  constructor() {
    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((e) => this.currentUrl.set(e.urlAfterRedirects));
  }

  ngOnInit(): void {
    if (!this.authService.isDemoSession()) {
      void this.notifStore.load(this.profileStore.profile()?.email);
    }
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.profileMenuOpen.set(false);
    this.notifPopoverOpen.set(false);
  }

  toggleProfileMenu(event: Event): void {
    event.stopPropagation();
    this.notifPopoverOpen.set(false);
    this.profileMenuOpen.update((v) => !v);
  }

  toggleNotifPopover(event: Event): void {
    event.stopPropagation();
    this.profileMenuOpen.set(false);
    this.notifPopoverOpen.update((v) => !v);
  }

  onRoleSwitch(roleValue: string): void {
    this.profileStore.setPreviewRole((roleValue || null) as HrmsRole | null);
    const active = this.activeNav();
    if (active && !this.profileStore.hasRole(active.roles)) {
      void this.router.navigate([this.profileStore.defaultDashboardRoute()]);
    }
    this.notifStore.push(
      'Role Preview Updated',
      `Sidebar visibility updated for ${roleValue || 'My Assigned Roles'}.`,
      active?.id ?? 'SCR-03'
    );
  }

  openManageAccount(): void {
    this.profileMenuOpen.set(false);
    const p = this.profileStore.profile();
    this.editFullName = p?.fullName ?? '';
    this.editDepartment = p?.department ?? '';
    this.editDesignation = p?.designation ?? '';
    this.manageAccountOpen.set(true);
  }

  async saveManageAccount(): Promise<void> {
    const patch = {
      fullName: this.editFullName.trim(),
      department: this.editDepartment.trim(),
      designation: this.editDesignation.trim(),
    };
    this.profileStore.updateAccountDetails(patch);
    this.manageAccountOpen.set(false);
    if (!this.authService.isDemoSession()) {
      try {
        await firstValueFrom(this.api.updateMyProfile(patch));
      } catch {
        // Keep local profile state when backend is offline
      }
    }
    this.notifStore.push(
      'Account Details Updated',
      `Updated profile for ${patch.fullName || this.editFullName}.`,
      this.activeNav()?.id ?? 'SCR-02',
      '[HRMS Portal] Account Profile Updated'
    );
  }

  openChangePhoto(): void {
    this.profileMenuOpen.set(false);
    this.pendingAvatar.set(this.profileStore.profile()?.avatarUrl);
    this.changePhotoOpen.set(true);
  }

  onAvatarFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file || file.size > 2 * 1024 * 1024) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        this.pendingAvatar.set(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async saveAvatar(): Promise<void> {
    const avatarUrl = this.pendingAvatar();
    this.profileStore.updateAvatar(avatarUrl);
    this.changePhotoOpen.set(false);
    if (!this.authService.isDemoSession()) {
      try {
        await firstValueFrom(this.api.updateMyProfile({ avatarUrl: avatarUrl ?? '' }));
      } catch {
        // Keep local avatar state when backend is offline
      }
    }
    this.notifStore.push(
      'Profile Photo Updated',
      'Updated user avatar in header profile.',
      this.activeNav()?.id ?? 'SCR-02',
      '[HRMS Portal] Profile Photo Updated'
    );
  }

  onSignOut(): void {
    const isDemo = this.authService.isDemoSession();
    this.profileMenuOpen.set(false);
    this.notifPopoverOpen.set(false);
    this.sessionTimeout.stop();
    this.notifStore.reset();
    this.authService.logout(!isDemo);
    this.profileStore.clear();
    if (isDemo) {
      void this.router.navigate(['/login']);
    }
  }
}
