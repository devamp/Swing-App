import { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { useMutation } from '@tanstack/react-query';
import { AuthField, AuthScreen, PasswordField } from '../../components/AuthScreen';
import { authService } from '../../services/authService';
import { SwingError } from '../../services/errorService';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function Login() {
  const navigation = useNavigation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const validateEmail = (value = email) => {
    const normalizedEmail = value.trim();
    const error = !normalizedEmail
      ? 'Email is required.'
      : !EMAIL_PATTERN.test(normalizedEmail)
        ? 'Enter a valid email address.'
        : '';
    setEmailError(error);
    return !error;
  };

  const validatePassword = (value = password) => {
    const error = value ? '' : 'Password is required.';
    setPasswordError(error);
    return !error;
  };

  const { mutate: logIn, isPending: isLoggingIn } = useMutation({
    mutationFn: ({ loginEmail, loginPassword }: { loginEmail: string; loginPassword: string }) =>
      authService.login(loginEmail, loginPassword),
    onSuccess: () => navigation.reset({ index: 0, routes: [{ name: 'Home' }] }),
    onError: (error) => SwingError.showAlert(error),
  });

  const handleLogin = () => {
    const isEmailValid = validateEmail();
    const isPasswordValid = validatePassword();

    if (!isEmailValid || !isPasswordValid) return;

    logIn({ loginEmail: email.trim(), loginPassword: password });
  };

  return (
    <AuthScreen
      title="Welcome back"
      submitLabel={isLoggingIn ? 'Logging in…' : 'Log in'}
      loading={isLoggingIn}
      onSubmit={handleLogin}
      prompt="New to Swing?"
      linkLabel="Find players near me"
      onLink={() => navigation.navigate('Onboarding')}
    >
      <AuthField
        label="Email"
        value={email}
        error={emailError}
        onChangeText={(value) => {
          setEmail(value);
          if (emailError) setEmailError('');
        }}
        onBlur={() => validateEmail()}
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
      />
      <PasswordField
        value={password}
        error={passwordError}
        onChangeText={(value) => {
          setPassword(value);
          if (passwordError) setPasswordError('');
        }}
        onBlur={() => validatePassword()}
        autoComplete="current-password"
        textContentType="password"
      />
    </AuthScreen>
  );
}
