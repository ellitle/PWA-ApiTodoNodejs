import { useState } from 'react';

import { Button, StyleSheet, Text, TextInput, View } from 'react-native';

import useAuthService from '../composables/services/authService';

interface LoginProps {
  onLogin: () => void;
  onRegister: () => void;
}

const Login = ({ onLogin, onRegister }: LoginProps) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const { login } = useAuthService();

  const handleLogin = async () => {
    try {
      setError('');

      await login({
        email: email.trim(),
        password,
      });

      onLogin();
    } catch (loginError) {
      setError(
        loginError instanceof Error
          ? loginError.message
          : 'Connexion impossible',
      );
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Scammistan Bank</Text>
      <Text style={styles.title}>Connexion</Text>

      {/* La solution pour la modification de la couleur du place holder a ete trouve avec l'AI */}
      <TextInput
        style={styles.input}
        placeholder="Adresse courriel"
        placeholderTextColor="#666666"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        autoCorrect={false}
      />
      {/* La solution pour la modification de la couleur du place holder du mot de passe a ete trouve avec l'AI */}
      <TextInput
        style={(styles.input, styles.secureTextEntry)}
        placeholder="Mot de passe"
        placeholderTextColor="#666666"
        value={password}
        onChangeText={setPassword}
        secureTextEntry={true}
      />

      {error !== '' && <Text style={styles.error}>{error}</Text>}

      <Button title="Se connecter" color="#15803d" onPress={handleLogin} />

      <Button title="Créer un compte" color="#15803d" onPress={onRegister} />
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

export default Login;
