import React, { useRef, useState } from 'react';
import {
  Code,
  Delete,
  History,
  Home,
  Image as ImageIcon,
  Info,
  Layers,
  Lock,
  MapPin,
  MonitorSmartphone,
  MousePointerClick,
  Pencil,
  Settings,
  Shield,
  SunMoon,
  Trash2,
} from 'lucide-react';
import {
  GITHUB_REPO_URL,
  GPLV3_URL,
  MAX_GLOBAL_SCALE_PERCENT,
  MIN_GLOBAL_SCALE_PERCENT,
  SCALE_PRESETS,
} from '../constants';
import {
  AppThemeMode,
  QuickActionButtonPosition,
  USER_AGENT_OPTIONS,
  UserAgentProfile,
} from '../types';
import { PreferencesState } from '../utils/preferences';
import {
  ConfirmationDialog,
  OpenSourceLicensesDialog,
  SingleChoiceDialog,
  TextInputDialog,
} from './Dialogs';
import {
  ExpressiveBottomSheet,
  ExpressiveListItem,
  ExpressiveSwitch,
} from './ExpressiveUI';

interface SettingsSheetProps {
  isOpen: boolean;
  onClose: () => void;
  prefs: PreferencesState;
  onUpdatePref: <K extends keyof PreferencesState>(key: K, value: PreferencesState[K]) => void;
  onResetSitePermissions: () => void;
  onResetHttpHosts: () => void;
  onClearCookiesAndData: () => void;
  onOpenExternal: (url: string) => void;
  onToast: (message: string) => void;
}

const FAB_POS_LABELS: Record<QuickActionButtonPosition, string> = {
  [QuickActionButtonPosition.BOTTOM_LEFT]: 'Bottom left',
  [QuickActionButtonPosition.BOTTOM_RIGHT]: 'Bottom right',
  [QuickActionButtonPosition.TOP_LEFT]: 'Top left',
  [QuickActionButtonPosition.TOP_RIGHT]: 'Top right',
};

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="mb-2 pl-3 text-sm font-semibold text-[var(--m3-primary)]">{children}</h3>
);

export const SettingsSheet: React.FC<SettingsSheetProps> = ({
  isOpen,
  onClose,
  prefs,
  onUpdatePref,
  onResetSitePermissions,
  onResetHttpHosts,
  onClearCookiesAndData,
  onOpenExternal,
  onToast,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [showHomeDialog, setShowHomeDialog] = useState(false);
  const [showFabPosDialog, setShowFabPosDialog] = useState(false);
  const [showUaDialog, setShowUaDialog] = useState(false);
  const [showCustomUaDialog, setShowCustomUaDialog] = useState(false);
  const [showClearPermissionsDialog, setShowClearPermissionsDialog] = useState(false);
  const [showClearHttpHostsDialog, setShowClearHttpHostsDialog] = useState(false);
  const [showClearCookiesDialog, setShowClearCookiesDialog] = useState(false);
  const [showLicensesDialog, setShowLicensesDialog] = useState(false);

  const currentUaOption =
    USER_AGENT_OPTIONS.find((u) => u.profile === prefs.userAgentProfile) ?? USER_AGENT_OPTIONS[0];
  const isCustomUa = prefs.userAgentProfile === UserAgentProfile.CUSTOM;
  const siteDataCount = isCustomUa ? 6 : 5;
  let siteDataIndex = 0;

  const handleBackgroundFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onToast('Unable to load that background image.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : null;
      if (result) {
        onUpdatePref('startPageBg', result);
        onToast('Start page background updated');
      } else {
        onToast('Unable to load that background image.');
      }
    };
    reader.onerror = () => onToast('Unable to load that background image.');
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <>
      <ExpressiveBottomSheet
        isOpen={isOpen}
        onClose={onClose}
        backMode
        title="Settings"
        subtitle="Browser Preferences"
        icon={<Settings size={18} />}
        maxWidthClass="max-w-2xl"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleBackgroundFileChange}
          className="hidden"
        />

        <div className="flex flex-col gap-6 pt-1 pb-4">
          {/* Appearance */}
          <section>
            <SectionTitle>Appearance</SectionTitle>
            <div className="rounded-[26px] bg-[var(--m3-surface-container-lowest)] p-4 dark:bg-[var(--m3-surface-container-high)]">
              <div className="mb-3 flex items-center gap-2.5 text-sm font-medium text-[var(--m3-on-surface)]">
                <SunMoon size={18} className="text-[var(--m3-primary)]" />
                Theme mode
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-full bg-[var(--m3-surface-container)] p-1 dark:bg-[var(--m3-surface-container-lowest)]/60">
                {[
                  { mode: AppThemeMode.AUTO, label: 'Auto' },
                  { mode: AppThemeMode.LIGHT, label: 'Light' },
                  { mode: AppThemeMode.DARK, label: 'Dark' },
                ].map((opt) => {
                  const active = prefs.themeMode === opt.mode;
                  return (
                    <button
                      key={opt.mode}
                      type="button"
                      onClick={() => onUpdatePref('themeMode', opt.mode)}
                      className={`h-10 rounded-full text-sm font-medium transition-colors ${
                        active
                          ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
                          : 'text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Display Scale */}
          <section>
            <SectionTitle>Display scale</SectionTitle>
            <div className="rounded-[26px] bg-[var(--m3-surface-container-lowest)] p-5 dark:bg-[var(--m3-surface-container-high)]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[15px] font-medium text-[var(--m3-on-surface)]">
                  Display scale
                </span>
                <span className="text-base font-semibold text-[var(--m3-primary)] tabular-nums">
                  {prefs.globalScalePercent}%
                </span>
              </div>
              <p className="mt-1 text-xs text-[var(--m3-on-surface-variant)]">
                Scale the browser UI and page content together ({MIN_GLOBAL_SCALE_PERCENT}%–{MAX_GLOBAL_SCALE_PERCENT}%).
              </p>

              <div className="mt-4">
                <input
                  type="range"
                  min={MIN_GLOBAL_SCALE_PERCENT}
                  max={MAX_GLOBAL_SCALE_PERCENT}
                  value={prefs.globalScalePercent}
                  onChange={(e) =>
                    onUpdatePref('globalScalePercent', parseInt(e.target.value, 10))
                  }
                  aria-label="Display scale percentage"
                  className="m3-slider"
                />
              </div>

              <div className="mt-4 flex flex-wrap justify-between gap-1.5">
                {SCALE_PRESETS.map((preset) => {
                  const selected = prefs.globalScalePercent === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onUpdatePref('globalScalePercent', preset)}
                      className={`h-9 flex-1 min-w-[56px] rounded-xl text-xs font-semibold tabular-nums transition-colors ${
                        selected
                          ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                          : 'bg-[var(--m3-surface-container)] text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container-highest)] dark:bg-[var(--m3-surface-container-lowest)]/60'
                      }`}
                    >
                      {preset}%
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Startup */}
          <section>
            <SectionTitle>Startup</SectionTitle>
            <div className="flex flex-col gap-[3px]">
              <ExpressiveListItem
                index={0}
                count={3}
                leadingIcon={<Home size={19} />}
                headline="Home page"
                supportingText={
                  prefs.homePageUrl
                    ? prefs.homePageUrl
                    : 'Home page: start page is active'
                }
                onClick={() => setShowHomeDialog(true)}
              />
              <ExpressiveListItem
                index={1}
                count={3}
                leadingIcon={<Layers size={19} />}
                headline="Restore tabs on launch"
                supportingText={
                  prefs.homePageUrl
                    ? 'Home page currently overrides tab restore.'
                    : 'When no home page is set, reopen the tabs you had open last time and return to the active one.'
                }
                trailingContent={
                  <ExpressiveSwitch
                    checked={prefs.restoreTabsOnLaunch}
                    onChange={(v) => onUpdatePref('restoreTabsOnLaunch', v)}
                    ariaLabel="Restore tabs on launch"
                  />
                }
                onClick={() => onUpdatePref('restoreTabsOnLaunch', !prefs.restoreTabsOnLaunch)}
              />
              <ExpressiveListItem
                index={2}
                count={3}
                leadingIcon={<History size={19} />}
                headline="Resume last page on launch"
                supportingText={
                  prefs.homePageUrl
                    ? 'Home page currently overrides last-page resume.'
                    : 'When no home page is set, open the last page you visited instead of the start page.'
                }
                trailingContent={
                  <ExpressiveSwitch
                    checked={prefs.resumeLastPageOnLaunch}
                    onChange={(v) => onUpdatePref('resumeLastPageOnLaunch', v)}
                    ariaLabel="Resume last page on launch"
                  />
                }
                onClick={() =>
                  onUpdatePref('resumeLastPageOnLaunch', !prefs.resumeLastPageOnLaunch)
                }
              />
            </div>
          </section>

          {/* In-app controls */}
          <section>
            <SectionTitle>In-app controls</SectionTitle>
            <div className="flex flex-col gap-[3px]">
              <ExpressiveListItem
                index={0}
                count={2}
                leadingIcon={<MousePointerClick size={19} />}
                headline="Always show floating button"
                supportingText="Keep the in-app button on-screen instead of auto-hiding it after touching the page."
                trailingContent={
                  <ExpressiveSwitch
                    checked={prefs.fabAlwaysVisible}
                    onChange={(v) => onUpdatePref('fabAlwaysVisible', v)}
                    ariaLabel="Always show floating button"
                  />
                }
                onClick={() => onUpdatePref('fabAlwaysVisible', !prefs.fabAlwaysVisible)}
              />
              <ExpressiveListItem
                index={1}
                count={2}
                leadingIcon={<Settings size={19} />}
                headline="Floating button position"
                supportingText={FAB_POS_LABELS[prefs.fabPosition]}
                onClick={() => setShowFabPosDialog(true)}
              />
            </div>
          </section>

          {/* Start page */}
          <section>
            <SectionTitle>Start page</SectionTitle>
            <div className="flex flex-col gap-[3px]">
              <ExpressiveListItem
                index={0}
                count={1}
                leadingIcon={<ImageIcon size={19} />}
                headline="Choose background"
                supportingText={
                  prefs.startPageBg
                    ? 'Background: custom image selected'
                    : 'Background: default gradient'
                }
                trailingContent={
                  prefs.startPageBg ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdatePref('startPageBg', null);
                        onToast('Start page background cleared');
                      }}
                      aria-label="Clear background"
                      className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-error-container)] hover:text-[var(--m3-on-error-container)]"
                    >
                      <Trash2 size={17} />
                    </button>
                  ) : null
                }
                onClick={() => fileInputRef.current?.click()}
              />
            </div>
          </section>

          {/* Privacy and site data */}
          <section>
            <SectionTitle>Privacy and site data</SectionTitle>
            <div className="flex flex-col gap-[3px]">
              <ExpressiveListItem
                index={siteDataIndex++}
                count={siteDataCount}
                leadingIcon={<MonitorSmartphone size={19} />}
                headline="User agent"
                supportingText={currentUaOption.title}
                onClick={() => setShowUaDialog(true)}
              />
              {isCustomUa && (
                <ExpressiveListItem
                  index={siteDataIndex++}
                  count={siteDataCount}
                  leadingIcon={<Pencil size={19} />}
                  headline="Custom User Agent"
                  supportingText={
                    prefs.customUserAgent.trim() || 'Falls back to Android Chrome if blank.'
                  }
                  onClick={() => setShowCustomUaDialog(true)}
                />
              )}
              <ExpressiveListItem
                index={siteDataIndex++}
                count={siteDataCount}
                leadingIcon={<Shield size={19} />}
                headline="DRM Widevine L3 enforcer"
                supportingText="Enforces Widevine L3 compatibility to resolve black screen or playback failures on unsupported hardware. Enabled by default."
                trailingContent={
                  <ExpressiveSwitch
                    checked={prefs.drmL3Enforcer}
                    onChange={(v) => onUpdatePref('drmL3Enforcer', v)}
                    ariaLabel="DRM Widevine L3 enforcer"
                  />
                }
                onClick={() => onUpdatePref('drmL3Enforcer', !prefs.drmL3Enforcer)}
              />
              <ExpressiveListItem
                index={siteDataIndex++}
                count={siteDataCount}
                leadingIcon={<Lock size={19} />}
                headline="Reset saved site permissions"
                supportingText={`Microphone (${prefs.allowedMicrophoneHosts.length}) · Location (${prefs.allowedLocationHosts.length})`}
                onClick={() => setShowClearPermissionsDialog(true)}
              />
              <ExpressiveListItem
                index={siteDataIndex++}
                count={siteDataCount}
                leadingIcon={<MapPin size={19} />}
                headline="Reset HTTP allowed hosts"
                supportingText={`${prefs.allowedCleartextHosts.length} allowed host(s)`}
                onClick={() => setShowClearHttpHostsDialog(true)}
              />
              <ExpressiveListItem
                index={siteDataIndex}
                count={siteDataCount}
                destructive
                leadingIcon={<Delete size={19} />}
                headline="Delete cookies and site data"
                supportingText="Manage saved site permissions, cookies, and local site data stored by the browser."
                onClick={() => setShowClearCookiesDialog(true)}
              />
            </div>
          </section>

          {/* Licenses */}
          <section>
            <SectionTitle>Licenses</SectionTitle>
            <div className="flex flex-col gap-[3px]">
              <ExpressiveListItem
                index={0}
                count={2}
                leadingIcon={<Code size={19} />}
                headline="Open-source licenses"
                supportingText="Third-party libraries and software notices"
                onClick={() => setShowLicensesDialog(true)}
              />
              <ExpressiveListItem
                index={1}
                count={2}
                leadingIcon={<Info size={19} />}
                headline="GNU General Public License v3.0"
                supportingText={`Free software distributed under GPLv3 without warranty. Based on AABrowser (${GITHUB_REPO_URL}).`}
                onClick={() => onOpenExternal(GPLV3_URL)}
              />
            </div>
          </section>
        </div>
      </ExpressiveBottomSheet>

      <TextInputDialog
        isOpen={showHomeDialog}
        title="Home page"
        placeholder="https://..."
        helperText="Leave empty to keep using the start page."
        initialValue={prefs.homePageUrl ?? ''}
        confirmLabel="OK"
        clearLabel="Clear home page"
        onConfirm={(val) => {
          onUpdatePref('homePageUrl', val || null);
          onToast(val ? 'Home page updated' : 'Home page cleared');
        }}
        onClear={() => {
          onUpdatePref('homePageUrl', null);
          onToast('Home page cleared');
        }}
        onClose={() => setShowHomeDialog(false)}
      />

      <SingleChoiceDialog
        isOpen={showFabPosDialog}
        title="Floating button position"
        selected={prefs.fabPosition}
        options={Object.values(QuickActionButtonPosition).map((pos) => ({
          value: pos,
          label: FAB_POS_LABELS[pos],
        }))}
        onSelect={(pos) => onUpdatePref('fabPosition', pos)}
        onClose={() => setShowFabPosDialog(false)}
      />

      <SingleChoiceDialog
        isOpen={showUaDialog}
        title="User agent"
        selected={prefs.userAgentProfile}
        options={USER_AGENT_OPTIONS.map((u) => ({
          value: u.profile,
          label: u.title,
          subtitle: u.subtitle,
        }))}
        onSelect={(profile) => {
          onUpdatePref('userAgentProfile', profile);
          if (profile === UserAgentProfile.CUSTOM) {
            setShowCustomUaDialog(true);
          }
        }}
        onClose={() => setShowUaDialog(false)}
      />

      <TextInputDialog
        isOpen={showCustomUaDialog}
        title="Custom User Agent"
        placeholder="Mozilla/5.0 ..."
        helperText="Falls back to Android Chrome if blank."
        initialValue={prefs.customUserAgent}
        confirmLabel="Apply"
        onConfirm={(val) => onUpdatePref('customUserAgent', val)}
        onClose={() => setShowCustomUaDialog(false)}
      />

      <ConfirmationDialog
        isOpen={showClearPermissionsDialog}
        title="Reset saved site permissions"
        message={
          'Saved site permissions will be deleted.\n\n- Microphone access you allowed will ask again\n- Location access you allowed will ask again\n- Client certificates chosen for automatic login will be reset'
        }
        destructive
        confirmLabel="Delete"
        onConfirm={() => {
          onResetSitePermissions();
          onToast('Saved site permissions removed');
        }}
        onClose={() => setShowClearPermissionsDialog(false)}
      />

      <ConfirmationDialog
        isOpen={showClearHttpHostsDialog}
        title="Reset HTTP allowed hosts"
        message={
          'Allowed HTTP (non-secure) hosts will be cleared.\n\nYou will be warned again when trying to load non-secure pages.'
        }
        destructive
        confirmLabel="Delete"
        onConfirm={() => {
          onResetHttpHosts();
          onToast('HTTP allowed hosts reset');
        }}
        onClose={() => setShowClearHttpHostsDialog(false)}
      />

      <ConfirmationDialog
        isOpen={showClearCookiesDialog}
        title="Delete cookies and site data"
        message={
          'Saved browser data will be deleted.\n\n- You may be signed out of websites\n- Login sessions may end\n- Site settings and saved form data may be reset'
        }
        destructive
        confirmLabel="Delete"
        onConfirm={() => {
          onClearCookiesAndData();
          onToast('Cookies and site data deleted');
        }}
        onClose={() => setShowClearCookiesDialog(false)}
      />

      <OpenSourceLicensesDialog
        isOpen={showLicensesDialog}
        onClose={() => setShowLicensesDialog(false)}
      />
    </>
  );
};
