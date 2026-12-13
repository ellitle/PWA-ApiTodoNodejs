import { useState } from 'react';

import { Button, StyleSheet, Text, TextInput, View } from 'react-native';

import useAuthService from '../composables/services/authService';

interface RegisterProps {
  onRegisterSuccess: () => void;
  onBackToLogin: () => void;
}

const Register = ({ onRegisterSuccess, onBackToLogin }: RegisterProps) => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [error, setError] = useState('');

  const { register } = useAuthService();

  const handleRegister = async () => {
    try {
      setError('');

      if (firstName.trim() === '' || lastName.trim() === '') {
        setError('Le prénom et le nom sont requis');
        return;
      }

      if (firstName.trim().length > 100 || lastName.trim().length > 100) {
        setError('Le prénom et le nom doivent contenir au plus 100 caractères');
        return;
      }

      if (email.trim() === '') {
        setError("L'adresse courriel est requise");
        return;
      }

      if (password === '') {
        setError('Le mot de passe est requis');
        return;
      }

      if (email.trim().length < 3 || email.trim().length > 200) {
        setError("L'adresse courriel doit contenir entre 3 et 200 caractères");
        return;
      }

      if (password.length < 6 || password.length > 200) {
        setError('Le mot de passe doit contenir entre 6 et 200 caractères');
        return;
      }

      if (password !== confirmPassword) {
        setError('Les mots de passe ne correspondent pas');
        return;
      }

      await register({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        password,
      });

      onRegisterSuccess();
    } catch (registrationError) {
      setError(
        registrationError instanceof Error
          ? registrationError.message
          : 'Impossible de créer le compte',
      );
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Créer un compte</Text>

      <TextInput
        style={styles.input}
        placeholder="Prénom"
        placeholderTextColor="#666666"
        value={firstName}
        onChangeText={setFirstName}
        maxLength={100}
      />

      <TextInput
        style={styles.input}
        placeholder="Nom de famille"
        placeholderTextColor="#666666"
        value={lastName}
        onChangeText={setLastName}
        maxLength={100}
      />

      <TextInput
        style={styles.input}
        placeholder="Adresse courriel"
        placeholderTextColor="#666666"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />

      <TextInput
        style={styles.input}
        placeholder="Mot de passe"
        placeholderTextColor="#666666"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      <TextInput
        style={styles.input}
        placeholder="Confirmer le mot de passe"
        placeholderTextColor="#666666"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        secureTextEntry
      />

      {error !== '' && <Text style={styles.error}>{error}</Text>}

      <Button
        title="Créer le compte"
        color="#15803d"
        onPress={handleRegister}
      />

      <Button
        title="Retour à la connexion"
        color="#ff1313"
        onPress={onBackToLogin}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 15,
  },

  title: {
    fontSize: 28,
    fontWeight: 'bold',
  },

  input: {
    borderWidth: 1,
    borderRadius: 5,
    padding: 10,
  },

  // le placeholder du password a etet fait avec l'AI dans https://chatgpt.com/s/cx_6af5ebb3273c81918a58e4c27ca171fd
  // le changement pour mon cell au lieu de l'emul a ete fait dans la meme convo
  secureTextEntry: {
    color: '#666666',
    borderWidth: 1,
    borderRadius: 5,
    padding: 10,
  },

  error: {
    fontSize: 14,
  },
});

export default Register;
