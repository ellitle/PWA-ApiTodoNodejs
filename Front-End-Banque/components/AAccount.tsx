import Account from '../types/Account';
import Transaction from '../types/Transaction';
import ATransaction from '../components/ATransaction';
import {
  Alert,
  Button,
  Modal,
  TextInput,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useState } from 'react';

interface AAccountProps {
  account: Account;
  onAddFunds: (amount: string) => Promise<void>;
  onTransfer: (email: string, amount: string) => Promise<void>;
}

//const de la modale pour l'ajout de fonds, fait avec aide d'AI
// lien conversation : https://chatgpt.com/s/cx_6b036f6b0c6c8191a40455da541aa956
const AAccount = ({ account, onAddFunds, onTransfer }: AAccountProps) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [detailsVisible, setDetailsVisible] = useState(false);
  const [amountAdded, setAmountAdded] = useState('');
  const [isDepositing, setIsDepositing] = useState(false);
  const [transferEmail, setTransferEmail] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [isTransferring, setIsTransferring] = useState(false);

  const closeModal = () => {
    if (!isDepositing) {
      setModalVisible(false);
    }
  };

  const closeTransferModal = () => {
    if (!isTransferring) {
      setDetailsVisible(false);
    }
  };

  const handleAddFunds = async () => {
    if (isDepositing) {
      return;
    }

    const input = amountAdded.trim().replace(',', '.');
    const amount = Number(input);
    if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(input) || amount <= 0) {
      Alert.alert(
        'Montant invalide',
        'Saisissez un montant positif avec au plus deux décimales.',
      );
      return;
    }

    setIsDepositing(true);
    try {
      await onAddFunds(amount.toFixed(2));
      setAmountAdded('');
      setModalVisible(false);
    } catch (error) {
      Alert.alert(
        'Dépôt impossible',
        error instanceof Error ? error.message : undefined,
      );
    } finally {
      setIsDepositing(false);
    }
  };

  const handleTransfer = async () => {
    if (isTransferring) {
      return;
    }

    const email = transferEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      Alert.alert('Courriel invalide', 'Vérifiez l’adresse du destinataire.');
      return;
    }

    const input = transferAmount.trim().replace(',', '.');
    const amount = Number(input);
    if (
      !/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(input) ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      amount >= 1e21
    ) {
      Alert.alert(
        'Montant invalide',
        'Saisissez un montant positif avec au plus deux décimales.',
      );
      return;
    }

    setIsTransferring(true);
    try {
      await onTransfer(email, amount.toFixed(2));
      setTransferEmail('');
      setTransferAmount('');
      setDetailsVisible(false);
    } catch (error) {
      Alert.alert(
        'Virement impossible',
        error instanceof Error ? error.message : undefined,
      );
    } finally {
      setIsTransferring(false);
    }
  };

  return (
    <View style={styles.account}>
      <Text style={styles.name}>{account.number ?? account.id}</Text>
      <Text>Solde : {account.balance.toFixed(2)}</Text>
      <Button
        title="Ajouter des fonds"
        color="#15803d"
        onPress={() => setModalVisible(true)}
      />
      <Button
        title="Faire un virement"
        color="#15803d"
        onPress={() => setDetailsVisible(true)}
      />

      {/* Affichage des transactions */}
      {account.transactions?.map((transaction: Transaction) => (
        <ATransaction key={transaction.id} transaction={transaction} />
      ))}

      {/* Creation de la modale pour le depot fait avec aide d'AI (meme que le lien en haut) */}
      {/* Convo : https://chatgpt.com/s/cx_6b036f6b0c6c8191a40455da541aa956 */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        onRequestClose={closeModal}
      >
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Montant du dépôt</Text>

          <TextInput
            style={styles.modalInput}
            accessibilityLabel="Montant à ajouter"
            placeholder="ex : 25.50"
            placeholderTextColor="#666666"
            keyboardType="decimal-pad"
            value={amountAdded}
            onChangeText={setAmountAdded}
          />

          <Button
            title="Confirmer"
            color="#15803d"
            disabled={isDepositing}
            onPress={handleAddFunds}
          />
          <Button title="Annuler" color="#ff6b16" onPress={closeModal} />
        </View>
      </Modal>
      {/* Verification de la creation d'une seconde modale pour la meme page */}
      {/* Convo : https://chatgpt.com/s/cx_6b1cb15586bc8191a93f1a1f43f85ebe */}
      <Modal
        visible={detailsVisible}
        animationType="slide"
        onRequestClose={() => setDetailsVisible(false)}
      >
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Virement</Text>
          {/* Les 2 text inputs pour le virement fait par l'autocomplete */}
          <TextInput
            style={styles.modalInput}
            accessibilityLabel="Courriel du destinataire"
            placeholder="ex : utilisateur@exemple.com"
            placeholderTextColor="#666666"
            keyboardType="email-address"
            value={transferEmail}
            onChangeText={setTransferEmail}
          />
          <TextInput
            style={styles.modalInput}
            accessibilityLabel="Montant à transférer"
            placeholder="ex : 25.50"
            placeholderTextColor="#666666"
            keyboardType="decimal-pad"
            value={transferAmount}
            onChangeText={setTransferAmount}
          />
          <Button
            title="Confirmer"
            color="#15803d"
            disabled={isTransferring}
            onPress={handleTransfer}
          />
          <Button
            title="Annuler"
            color="#ff6b16"
            onPress={closeTransferModal}
          />
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  account: {
    padding: 15,
    marginVertical: 5,
    borderWidth: 1,
    borderRadius: 5,
  },
  name: {
    fontSize: 18,
  },
  // CSS de la modale pour l'ajout de fonds, fait avec aide d'AI
  // Convo : https://chatgpt.com/s/cx_6b036db65028819197e929335e7a1ec0
  modalContent: {
    alignSelf: 'center',
    width: '90%',
    maxWidth: 480,
    marginVertical: 'auto',
    padding: 15,
    gap: 12,
    backgroundColor: '#fff',
    borderColor: '#000',
    borderWidth: 1,
    borderRadius: 5,
  },
  modalTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#000',
  },
  modalInput: {
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#f0fdf4',
    borderColor: '#15803d',
    borderWidth: 1,
    borderRadius: 5,
    color: '#166534',
    fontSize: 18,
  },
});

export default AAccount;
