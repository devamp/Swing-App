import { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { useMutation } from '@tanstack/react-query';
import { AuthField, AuthScreen, PasswordField } from '../../components/AuthScreen';
import { authService } from '../../services/authService';
import type { StaticScreenProps } from '@react-navigation/native';
import type { SignUpCredentials } from '../../types';
import { isValidPreferences } from './onboarding/onboardingPreferences';
import { SwingBadRequestError, SwingError } from '../../services/errorService';
import type { OnboardingMatchPreferencesParams } from './onboarding/OnboardingFlowTypes';

type SignUpProps = StaticScreenProps<OnboardingMatchPreferencesParams>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

export function SignUp({ route }: SignUpProps) {
  const navigation = useNavigation();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [usernameError, setUsernameError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const { params } = route;

  const validateUsername = (value = username) => {
    const error = value.trim() ? '' : 'Username is required.';
    setUsernameError(error);
    return !error;
  };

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
    const error = !value
      ? 'Password is required.'
      : value.length < MIN_PASSWORD_LENGTH
        ? `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
        : '';
    setPasswordError(error);
    return !error;
  };

  const { mutate: signUp, isPending: isSigningUp } = useMutation({
    mutationFn: (credentials: SignUpCredentials) => {
      if (!isValidPreferences(params)) {
        throw new SwingBadRequestError(
          'Go back and check your search preferences before signing up.',
        );
      }
      return authService.signUp(credentials, params);
    },
    onSuccess: () => {
      navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
    },
    onError: (error) => SwingError.showAlert(error),
  });

  const handleSignUp = () => {
    const isUsernameValid = validateUsername();
    const isEmailValid = validateEmail();
    const isPasswordValid = validatePassword();

    if (!isUsernameValid || !isEmailValid || !isPasswordValid) return;

    signUp({
      username: username.trim(),
      email: email.trim(),
      password,
    });
  };

  return (
    <AuthScreen
      title="Join Swing"
      submitLabel={isSigningUp ? 'Creating profile…' : 'Create profile'}
      loading={isSigningUp}
      onSubmit={handleSignUp}
      prompt="Already have an account?"
      linkLabel="Log in"
      onLink={() => navigation.navigate('Login')}
    >
      <AuthField
        label="Username"
        value={username}
        error={usernameError}
        onChangeText={(value) => {
          setUsername(value);
          if (usernameError) setUsernameError('');
        }}
        onBlur={() => validateUsername()}
        autoComplete="username"
        textContentType="username"
      />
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
        autoComplete="new-password"
        textContentType="newPassword"
        placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
      />
    </AuthScreen>
  );
}
