import { router } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AmbientBackground } from '../components/AmbientBackground';
import { Glass } from '../components/Glass';
import { useAppStore } from '../store/AppStore';
import { APP_COLORS } from '../theme/genreThemes';

const RANDOM_NAMES = ['quietotter', 'inkfox', 'pagecat', 'nightowl', 'moonmoth', 'paperplane', 'teadragon'];

export default function Register() {
  const { register } = useAppStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState<string | null>(null);

  const randomNick = () =>
    setNickname(RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)] + Math.floor(Math.random() * 100));

  const submit = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Please enter a valid email address.');
    if (password.length < 6) return setError('Your password needs at least 6 characters.');
    if (nickname.trim().length < 3) return setError('Your nickname needs at least 3 characters.');
    setError(null);
    await register(email, password, nickname);
    router.replace('/genres');
  };

  return (
    <AmbientBackground>
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <Glass radius={28} style={styles.logo}>
              <Text style={{ fontSize: 38 }}>📚</Text>
            </Glass>
            <Text style={styles.title}>BookSwipe</Text>
            <Text style={styles.subtitle}>Find your next favourite book with a swipe.</Text>

            <Glass strong radius={26} style={styles.form}>
              <Field label="Email">
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoComplete="email"
                  placeholder="you@example.com"
                  placeholderTextColor={APP_COLORS.faint}
                />
              </Field>
              <Field label="Password">
                <View style={styles.passwordRow}>
                  <TextInput
                    style={[styles.input, styles.passwordInput]}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    autoComplete="new-password"
                    placeholder="At least 6 characters"
                    placeholderTextColor={APP_COLORS.faint}
                  />
                  <Pressable
                    onPress={() => setShowPassword((visible) => !visible)}
                    accessibilityRole="button"
                    accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                    style={styles.passwordToggle}
                  >
                    <Text style={styles.passwordToggleText}>{showPassword ? 'Hide' : 'Show'}</Text>
                  </Pressable>
                </View>
              </Field>
              <Field label="Nickname">
                <View style={styles.nickRow}>
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    value={nickname}
                    onChangeText={setNickname}
                    autoCapitalize="none"
                    placeholder="e.g. quietotter"
                    placeholderTextColor={APP_COLORS.faint}
                  />
                  <Pressable style={styles.dice} onPress={randomNick} accessibilityLabel="Random nickname">
                    <Text style={{ fontSize: 20 }}>🎲</Text>
                  </Pressable>
                </View>
              </Field>
              <View style={styles.note}>
                <Text style={{ fontSize: 14 }}>🕶️</Text>
                <Text style={styles.noteText}>
                  You stay anonymous. Other readers only see your nickname, never your email.
                </Text>
              </View>

              {error && <Text style={styles.error}>{error}</Text>}

              <Pressable style={styles.button} onPress={submit}>
                <Text style={styles.buttonText}>Create account</Text>
              </Pressable>
            </Glass>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </AmbientBackground>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingTop: 36 },
  logo: { width: 76, height: 76, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  title: {
    fontSize: 32,
    fontWeight: '800',
    textAlign: 'center',
    color: APP_COLORS.text,
    marginTop: 16,
    letterSpacing: -0.5,
  },
  subtitle: { fontSize: 16, textAlign: 'center', color: APP_COLORS.muted, marginTop: 4, marginBottom: 28 },
  form: { padding: 20, gap: 16 },
  label: { fontSize: 13, fontWeight: '600', color: APP_COLORS.muted },
  input: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderWidth: 1,
    borderColor: APP_COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 16,
    color: APP_COLORS.text,
  },
  passwordRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  passwordInput: { flex: 1 },
  passwordToggle: { paddingHorizontal: 8, paddingVertical: 10 },
  passwordToggleText: { color: APP_COLORS.primary, fontWeight: '700' },
  nickRow: { flexDirection: 'row', gap: 8 },
  dice: {
    width: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: APP_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  note: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: APP_COLORS.primarySoft,
    borderRadius: 14,
    padding: 12,
  },
  noteText: { flex: 1, fontSize: 13, color: APP_COLORS.primary, lineHeight: 18 },
  error: { color: APP_COLORS.nope, fontWeight: '600' },
  button: {
    backgroundColor: APP_COLORS.text,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
  },
  buttonText: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
