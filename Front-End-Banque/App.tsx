/**
 * @format
 */

import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import AAccount from './components/AAccount';
import ATransaction from './components/ATransaction';
import Login from './components/Login';
import Register from './components/Register';
import useAccountService from './composables/services/useAccountService';
import useAuthService from './composables/services/authService';
import Account from './types/Account';
import useTransactionService from './composables/services/useTransactionService';
import Transaction from './types/Transaction';

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <AppContent />
    </SafeAreaProvider>
  );
}

function AppContent() {
  const safeAreaInsets = useSafeAreaInsets();

  // =========================
  // AUTHENTICATION
  // =========================

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [authScreen, setAuthScreen] = useState<'login' | 'register'>('login');
  const { logout } = useAuthService();

  // =========================
  // ACCOUNT SERVICE
  // =========================

  const { getAccounts, depositFunds, transferFunds } = useAccountService();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const { getTransactions } = useTransactionService();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [allTransactions, setAllTransactions] = useState<Transaction[] | null>(
    null,
  );

  // =========================
  // LOAD ACCOUNTS
  // =========================

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    let isActive = true;

    const loadAccounts = async () => {
      try {
        const data = await getAccounts();
        if (isActive) {
          setAccounts(data);
        }
      } catch (loadError) {
        if (isActive) {
          Alert.alert(
            'Impossible de récupérer les comptes',
            loadError instanceof Error
              ? loadError.message
              : 'Impossible de récupérer les comptes',
          );
        }
      }
    };

    loadAccounts();

    return () => {
      isActive = false;
    };
  }, [isAuthenticated, getAccounts]);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    let isActive = true;

    const loadTransactions = async () => {
      try {
        const data = await getTransactions();
        if (isActive) {
          setTransactions(data);
        }
      } catch (error) {
        if (isActive) {
          Alert.alert(
            'Impossible de récupérer les transactions',
            error instanceof Error ? error.message : undefined,
          );
        }
      }
    };

    loadTransactions();

    getTransactions(true)
      .then(data => {
        if (isActive) {
          setAllTransactions(data);
        }
      })
      .catch(() => {
        if (isActive) {
          setAllTransactions(null);
        }
      });

    return () => {
      isActive = false;
    };
  }, [isAuthenticated, getTransactions]);

  // =========================
  // LOGOUT
  // =========================

  const handleLogout = async () => {
    if (isLoggingOut) {
      return;
    }

    setIsLoggingOut(true);

    try {
      await logout();
      setIsAuthenticated(false);
      setAccounts([]);
      setTransactions([]);
      setAllTransactions(null);
      setSelectedAccountId('');
      setAuthScreen('login');
    } catch (logoutError) {
      Alert.alert(
        'Déconnexion impossible',
        logoutError instanceof Error
          ? logoutError.message
          : 'Impossible de contacter le serveur',
      );
    } finally {
      setIsLoggingOut(false);
    }
  };

  const safeAreaStyle = {
    paddingTop: safeAreaInsets.top,
    paddingBottom: safeAreaInsets.bottom,
    paddingLeft: safeAreaInsets.left + 20,
    paddingRight: safeAreaInsets.right + 20,
  };

  // =========================
  // REGISTER SCREEN
  // =========================

  if (!isAuthenticated && authScreen === 'register') {
    return (
      <View style={[styles.container, styles.authContainer, safeAreaStyle]}>
        <Register
          onRegisterSuccess={() => setAuthScreen('login')}
          onBackToLogin={() => setAuthScreen('login')}
        />
      </View>
    );
  }

  // =========================
  // LOGIN SCREEN
  // =========================

  if (!isAuthenticated) {
    return (
      <View style={[styles.container, styles.authContainer, safeAreaStyle]}>
        <Login
          onLogin={() => setIsAuthenticated(true)}
          onRegister={() => setAuthScreen('register')}
        />
      </View>
    );
  }

  // =========================
  // ACCOUNT SCREEN
  // =========================

  const selectedAccount = accounts.find(
    account => account.id === selectedAccountId,
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, safeAreaStyle]}
      keyboardShouldPersistTaps="handled"
    >
      <Button
        title="Déconnection"
        color="#15803d"
        disabled={isLoggingOut}
        onPress={handleLogout}
      />
      {allTransactions !== null && (
        <View>
          <Text style={styles.title}>Toutes les transactions</Text>
          {allTransactions.length === 0 ? (
            <Text>Aucune transaction disponible.</Text>
          ) : (
            allTransactions.map(transaction => (
              <ATransaction key={transaction.id} transaction={transaction} />
            ))
          )}
        </View>
      )}
      <Text style={styles.title}>Mon compte</Text>

      {accounts.length === 0 ? (
        <Text>Aucun compte disponible.</Text>
      ) : (
        <View>
          <Text>
            Compte sélectionné :{' '}
            {selectedAccount?.number ?? selectedAccount?.id}
          </Text>
          <View style={styles.options}>
            {accounts.map(account => (
              <Pressable
                key={account.id}
                style={[
                  styles.option,
                  account.id === selectedAccountId && styles.selectedOption,
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Compte ${account.number ?? account.id}`}
                accessibilityState={{
                  selected: account.id === selectedAccountId,
                }}
                onPress={() => {
                  setSelectedAccountId(account.id);
                }}
              >
                <Text
                  style={[
                    styles.optionText,
                    account.id === selectedAccountId &&
                      styles.selectedOptionText,
                  ]}
                >
                  Compte {account.number ?? account.id}
                </Text>
              </Pressable>
            ))}
          </View>

          {selectedAccount && (
            <View>
              <AAccount
                account={{
                  ...selectedAccount,
                  transactions: transactions.filter(
                    transaction =>
                      transaction.senderId === selectedAccount.id ||
                      transaction.receiverId === selectedAccount.id,
                  ),
                }}
                onAddFunds={async amount => {
                  const updatedAccount = await depositFunds(
                    selectedAccount.id,
                    amount,
                  );
                  setAccounts(currentAccounts =>
                    currentAccounts.map(account =>
                      account.id === selectedAccount.id
                        ? { ...account, balance: updatedAccount.balance }
                        : account,
                    ),
                  );
                }}
                onTransfer={async (email, amount) => {
                  await transferFunds(email, amount);

                  try {
                    const updatedAccounts = await getAccounts();
                    setAccounts(updatedAccounts);
                  } catch {
                    Alert.alert(
                      'Virement effectué',
                      'Le solde n’a pas pu être actualisé.',
                    );
                  }
                }}
              />
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    flexGrow: 1,
    gap: 20,
  },
  authContainer: {
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  options: {
    borderWidth: 1,
    borderColor: '#15803d',
    borderRadius: 5,
    overflow: 'hidden',
  },
  option: {
    padding: 15,
    backgroundColor: '#f0fdf4',
  },
  selectedOption: {
    backgroundColor: '#15803d',
  },
  optionText: {
    color: '#166534',
  },
  selectedOptionText: {
    color: '#fff',
  },
});

export default App;
