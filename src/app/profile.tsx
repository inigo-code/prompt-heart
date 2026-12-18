import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, TextInput } from '@/components/AppText';
import { KeyboardSafe } from '@/components/KeyboardSafe';
import { Tap } from '@/components/Tap';
import { ActionSheet } from '@/components/ActionSheet';
import { Avatar } from '@/components/Avatar';
import { InsightsSection } from '@/components/profile/InsightsSection';
import { SignOutSheet } from '@/components/SignOutSheet';
import { Row, Section } from '@/components/SettingsUI';
import { useToast } from '@/components/Toast';
import { shownError } from '@/lib/errors';
import { deleteLocalImage } from '@/lib/images';
import { PatronBadge, usePatron } from '@/lib/premium';
import { premiumUi } from '@/lib/premiumSetup';
import type { Theme } from '@/lib/theme';
import { font, fonts, useTheme } from '@/lib/theme';
import { useForgetAllBlanks } from '@/lib/useCopyPrompt';
import { useActivity } from '@/profile/ActivityProvider';
import { BIO_MAX, useProfile } from '@/profile/ProfileProvider';
import { useHistory } from '@/store/HistoryProvider';
import { usePromptStore } from '@/store/PromptStore';
import { useSync } from '@/sync/SyncProvider';


const FAILED: Record<string, string> = {
  photo: "Couldn't change your photo. Try again.",
  name: "Couldn't save your name. Try again.",
  email: "Couldn't change your email. Try again.",
  password: "Couldn't change your password. Try again.",
  delete: "Couldn't delete your account. Try again.",
};

const SYNC_LABEL = {
  unconfigured: 'Not set up',
  'signed-out': 'Signed out',
  idle: 'On',
  syncing: 'Syncing…',
  waiting: 'Changes waiting',
  synced: 'Up to date',
  error: 'Needs attention',
} as const;

export default function ProfileScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const profile = useProfile();
  const sync = useSync();
  const store = usePromptStore();
  const signedIn = !!sync.user;
  const patron = usePatron().visible;

  const activity = useActivity();
  const history = useHistory();
  const forgetAllBlanks = useForgetAllBlanks();
  const [name, setName] = useState(profile.name);
  const [bio, setBio] = useState(profile.bio);
  const [synced, setSynced] = useState({ name: profile.name, bio: profile.bio });
  // Pick up a name or bio that arrives from the account (another device) while this screen is open.
  if (profile.name !== synced.name || profile.bio !== synced.bio) {
    if (profile.name !== synced.name) setName(profile.name);
    if (profile.bio !== synced.bio) setBio(profile.bio);
    setSynced({ name: profile.name, bio: profile.bio });
  }
  const aboutChanged = name.trim() !== profile.name || bio.trim() !== profile.bio;

  const [editing, setEditing] = useState<'email' | 'password' | null>(null);
  // Name and bio show as text; Edit opens the fields, and Save or Cancel closes them again.
  const [aboutOpen, setAboutOpen] = useState(false);
  const [photoMenu, setPhotoMenu] = useState(false);
  const [deleteMenu, setDeleteMenu] = useState(false);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const run = async (key: string, fn: () => Promise<string | void>) => {
    setBusy(key);
    try {
      const msg = await fn();
      if (msg) toast(msg);
    } catch (e) {
      toast(shownError(e, FAILED[key] ?? "That didn't work. Try again."));
    } finally {
      setBusy(null);
    }
  };

  const closeAbout = () => {
    Keyboard.dismiss();
    setAboutOpen(false);
  };
  const cancelAbout = () => {
    setName(profile.name);
    setBio(profile.bio);
    closeAbout();
  };
  const saveAbout = () => {
    if (!aboutChanged) return closeAbout();
    run('name', async () => {
      if (name.trim() !== profile.name) await profile.setName(name);
      if (bio.trim() !== profile.bio) await profile.setBio(bio);
      closeAbout();
      return 'Saved';
    });
  };

  const deleteAccount = (eraseDevice: boolean) =>
    run('delete', async () => {
      await sync.deleteAccount();
      profile.clear();
      if (eraseDevice) {
        store.eraseAll().forEach(deleteLocalImage);
        history.clearAll();
        activity.clear();
        forgetAllBlanks();
      }
      router.replace('/');
      return eraseDevice ? 'Account deleted and this device erased' : 'Account deleted. Your prompts are still on this device.';
    });

  return (
    <KeyboardSafe style={{ backgroundColor: theme.bg }}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <Pressable
            onPress={() => (profile.canChangePhoto ? setPhotoMenu(true) : toast('Photos can be changed in the phone app.'))}
            accessibilityRole="button"
            accessibilityLabel="Change profile photo"
            style={({ pressed }) => [{ opacity: pressed ? 0.8 : 1 }]}
          >
            <Avatar theme={theme} uri={profile.avatarUri} name={profile.displayName} size={104} />
            <View style={[styles.camera, { backgroundColor: theme.accent, borderColor: theme.bg }]}>
              {busy === 'photo' ? <ActivityIndicator size="small" color={theme.accentText} /> : <Ionicons name="camera" size={16} color={theme.accentText} />}
            </View>
          </Pressable>
          {aboutOpen ? (
            <Animated.View entering={FadeInDown.duration(220)} style={[styles.editor, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <TextInput
                value={name}
                onChangeText={setName}
                onSubmitEditing={saveAbout}
                autoFocus
                placeholder="Your name"
                placeholderTextColor={theme.textMuted}
                autoCapitalize="words"
                autoComplete="name"
                textContentType="name"
                returnKeyType="done"
                accessibilityLabel="Your name"
                style={[styles.input, { color: theme.text, borderBottomColor: theme.border }]}
              />
              <TextInput
                value={bio}
                onChangeText={(t) => setBio(t.slice(0, BIO_MAX))}
                placeholder="A line about you"
                placeholderTextColor={theme.textMuted}
                multiline
                maxLength={BIO_MAX}
                accessibilityLabel="Your bio"
                style={[styles.bioInput, { color: theme.text }]}
              />
              <View style={styles.aboutFoot}>
                <Text style={[styles.count, { color: theme.textMuted }]}>
                  {bio.length} / {BIO_MAX}
                </Text>
                {busy === 'name' ? (
                  <ActivityIndicator color={theme.textMuted} />
                ) : (
                  <View style={styles.aboutActions}>
                    <Tap
                      onPress={cancelAbout}
                      accessibilityRole="button"
                      accessibilityLabel="Cancel editing name and bio"
                      hitSlop={{ top: 7, bottom: 7 }}
                      style={[styles.nameSave, { backgroundColor: theme.chip }]}
                    >
                      <Text style={[styles.nameSaveText, { color: theme.text }]}>Cancel</Text>
                    </Tap>
                    <Tap
                      onPress={saveAbout}
                      accessibilityRole="button"
                      accessibilityLabel="Save name and bio"
                      hitSlop={{ top: 7, bottom: 7 }}
                      style={[styles.nameSave, { backgroundColor: theme.primary }]}
                    >
                      <Text style={[styles.nameSaveText, { color: theme.primaryText }]}>Save</Text>
                    </Tap>
                  </View>
                )}
              </View>
            </Animated.View>
          ) : (
            <Animated.View entering={FadeIn.duration(200)} style={styles.who}>
              <Text style={[styles.hello, { color: profile.name ? theme.text : theme.textMuted }]}>{profile.name || 'Add your name'}</Text>
              {/* Your patron badge, while "Show my badge" is on (Settings › Support Heart Apps). */}
              <PatronBadge ui={premiumUi(theme)} level={patron} style={styles.patron} />
              {!!profile.bio && <Text style={[styles.bio, { color: theme.text }]}>{profile.bio}</Text>}
              {sync.user?.email && <Text style={[styles.email, { color: theme.textMuted }]}>{sync.user.email}</Text>}
              <Tap
                onPress={() => setAboutOpen(true)}
                accessibilityRole="button"
                accessibilityLabel="Edit name and bio"
                hitSlop={4}
                style={[styles.editChip, { backgroundColor: theme.chip }]}
              >
                <Ionicons name="create-outline" size={17} color={theme.text} />
                <Text style={[styles.editChipText, { color: theme.text }]}>Edit</Text>
              </Tap>
            </Animated.View>
          )}
        </View>

        <InsightsSection theme={theme} />

        {signedIn ? (
          <Section theme={theme} title="Account">
            <Row theme={theme} icon="mail-outline" label="Email" value={sync.user?.email ?? ''} onPress={() => setEditing(editing === 'email' ? null : 'email')} />
            {editing === 'email' && (
              <EmailForm
                theme={theme}
                current={sync.user?.email ?? ''}
                busy={busy === 'email'}
                onSave={(email) =>
                  run('email', async () => {
                    const result = await sync.updateEmail(email);
                    setEditing(null);
                    return result === 'changed'
                      ? 'Email updated'
                      : 'Check your inbox (and your old one) to confirm the change';
                  })
                }
              />
            )}
            <Row theme={theme} icon="key-outline" label="Password" value="••••••••" onPress={() => setEditing(editing === 'password' ? null : 'password')} />
            {editing === 'password' && (
              <PasswordForm
                theme={theme}
                busy={busy === 'password'}
                onSave={(pw) =>
                  run('password', async () => {
                    await sync.updatePassword(pw);
                    setEditing(null);
                    return 'Password changed';
                  })
                }
              />
            )}
            <Row theme={theme} icon="cloud-outline" label="Cloud sync" value={SYNC_LABEL[sync.status]} onPress={() => router.push('/account')} />
            <Row
              theme={theme}
              icon="log-out-outline"
              label="Sign out"
              busy={busy === 'signout'}
              last
              onPress={() => setSignOutOpen(true)}
            />
          </Section>
        ) : (
          <Section theme={theme} title="Account" footer="Sign in to back up your prompts, keep them in sync across devices, and save your name and photo to your account.">
            <Row
              theme={theme}
              icon="cloud-upload-outline"
              label={sync.status === 'unconfigured' ? 'Cloud sync isn’t set up' : 'Sign in or create an account'}
              onPress={() => router.push('/account')}
              last
            />
          </Section>
        )}

        {signedIn && (
          <Section
            theme={theme}
            title="Danger zone"
            footer="Deleting your account permanently removes it and all your prompts, categories and images from the cloud, on every device. This can't be undone."
          >
            <Row theme={theme} icon="trash-outline" label="Delete account" destructive busy={busy === 'delete'} last onPress={() => setDeleteMenu(true)} />
          </Section>
        )}
      </ScrollView>

      <SignOutSheet visible={signOutOpen} onClose={() => setSignOutOpen(false)} onBusy={(b) => setBusy(b ? 'signout' : null)} />

      <ActionSheet
        visible={photoMenu}
        title="Profile photo"
        onClose={() => setPhotoMenu(false)}
        actions={[
          { label: profile.avatarUri ? 'Choose a new photo' : 'Choose a photo', icon: 'image-outline', onPress: () => run('photo', async () => ((await profile.pickAvatar()) ? 'Photo updated' : undefined)) },
          ...(profile.avatarUri ? [{ label: 'Remove photo', icon: 'trash-outline' as const, destructive: true, onPress: () => setRemovePhoto(true) }] : []),
        ]}
      />

      <ActionSheet
        visible={removePhoto}
        title="Remove your profile photo? It's removed from this phone and from your account."
        onClose={() => setRemovePhoto(false)}
        actions={[{ label: 'Remove photo', icon: 'trash-outline', destructive: true, onPress: () => run('photo', async () => (await profile.removeAvatar(), 'Photo removed')) }]}
      />

      <ActionSheet
        visible={deleteMenu}
        title={`Delete the account ${sync.user?.email ?? ''} for good? Your prompts, categories and images are removed from the cloud. This can't be undone.`}
        onClose={() => setDeleteMenu(false)}
        actions={[
          { label: 'Delete account, keep prompts on this phone', icon: 'cloud-offline-outline', destructive: true, onPress: () => deleteAccount(false) },
          { label: 'Delete account and erase this phone', icon: 'trash-outline', destructive: true, onPress: () => deleteAccount(true) },
        ]}
      />
    </KeyboardSafe>
  );
}

function EmailForm({ theme, current, busy, onSave }: { theme: Theme; current: string; busy: boolean; onSave: (email: string) => void }) {
  const [email, setEmail] = useState(current);
  const valid = /^\S+@\S+\.\S+$/.test(email.trim()) && email.trim().toLowerCase() !== current.toLowerCase();
  return (
    <View style={[styles.form, { borderBottomColor: theme.border }]}>
      <TextInput
        value={email}
        onChangeText={setEmail}
        placeholder="New email"
        placeholderTextColor={theme.textMuted}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        autoFocus
        style={[styles.formInput, { color: theme.text, backgroundColor: theme.bg, borderColor: theme.border }]}
      />
      <SaveButton theme={theme} label="Change email" disabled={!valid} busy={busy} onPress={() => onSave(email)} />
    </View>
  );
}

function PasswordForm({ theme, busy, onSave }: { theme: Theme; busy: boolean; onSave: (pw: string) => void }) {
  const [pw, setPw] = useState('');
  const [again, setAgain] = useState('');
  const mismatch = again.length > 0 && pw !== again;
  return (
    <View style={[styles.form, { borderBottomColor: theme.border }]}>
      <TextInput
        value={pw}
        onChangeText={setPw}
        placeholder="New password (at least 6 characters)"
        placeholderTextColor={theme.textMuted}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        autoFocus
        style={[styles.formInput, { color: theme.text, backgroundColor: theme.bg, borderColor: theme.border }]}
      />
      <TextInput
        value={again}
        onChangeText={setAgain}
        placeholder="Type it again"
        placeholderTextColor={theme.textMuted}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        style={[styles.formInput, { color: theme.text, backgroundColor: theme.bg, borderColor: mismatch ? theme.danger : theme.border }]}
      />
      {mismatch && <Text style={{ color: theme.danger, fontSize: font.caption }}>Passwords don&apos;t match.</Text>}
      <SaveButton theme={theme} label="Change password" disabled={pw.length < 6 || pw !== again} busy={busy} onPress={() => onSave(pw)} />
    </View>
  );
}

function SaveButton({ theme, label, disabled, busy, onPress }: { theme: Theme; label: string; disabled: boolean; busy: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || busy}
      style={[styles.save, { backgroundColor: disabled ? theme.chip : theme.primary }]}
    >
      {busy ? <ActivityIndicator color={theme.primaryText} /> : <Text style={[styles.saveText, { color: disabled ? theme.textMuted : theme.primaryText }]}>{label}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 24 },
  hero: { alignItems: 'center', gap: 6, paddingTop: 8 },
  camera: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hello: { fontFamily: fonts.head, fontSize: font.largeTitle, lineHeight: 36, fontWeight: '800', letterSpacing: -0.6, marginTop: 8 },
  email: { fontSize: font.body },
  cardBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 16, borderRadius: 20, marginTop: 8 },
  cardBtnText: { fontSize: font.body, fontWeight: '700' },
  bio: { fontSize: font.body, lineHeight: 22, textAlign: 'center', maxWidth: 320 },
  input: { fontSize: font.headline, height: 52, paddingHorizontal: 16, borderBottomWidth: StyleSheet.hairlineWidth },
  bioInput: { fontSize: font.body, lineHeight: 22, minHeight: 72, paddingHorizontal: 16, paddingTop: 12, textAlignVertical: 'top' },
  aboutFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, paddingHorizontal: 16, paddingBottom: 10 },
  count: { fontSize: font.caption },
  nameSave: { paddingHorizontal: 16, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  nameSaveText: { fontSize: font.body, fontWeight: '800' },
  aboutActions: { flexDirection: 'row', gap: 8 },
  who: { alignItems: 'center', gap: 4 },
  patron: { alignSelf: 'center', marginVertical: 2 },
  editor: { alignSelf: 'stretch', borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden', marginTop: 8 },
  editChip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 16, borderRadius: 20, marginTop: 10 },
  editChipText: { fontSize: font.body, fontWeight: '700' },
  form: { padding: 16, gap: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  formInput: { fontSize: font.body, height: 46, borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12 },
  save: { height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  saveText: { fontSize: font.body, fontWeight: '700' },
});
