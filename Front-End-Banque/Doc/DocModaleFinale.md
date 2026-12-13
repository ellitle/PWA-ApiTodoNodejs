# Guide de création d’une modale en react-native

La modale est un composant de React Native. Pour l’utiliser, on importe `Modal` depuis `react-native`.

```javascript
import { Modal } from 'react-native';
```


On utilise également le hook `useState` de React pour contrôler l’affichage de la modale.

```javascript
import { useState } from 'react';
```

## Créer une modale

On commence par importer `useState` ainsi que les composants `Modal`, `Button`, `Text` et `View`.

```javascript
import { useState } from 'react';
import { Modal, Button, Text, View } from 'react-native';
```

Une fois les imports en place, on crée un composant, dans cet exemple `MonEcran`, on initialise l’état du useState qui contrôle la visibilité de la modale et on définit la fonction qui permet de la fermer.

```javascript
export default function MonEcran() {
  const [modaleVisible, setModaleVisible] = useState(false);
  const fermerModale = () => setModaleVisible(false);
}
```

L’état `modaleVisible` contient un booléen. La valeur `true` affiche la modale et la valeur `false` la masque. On associe la fonction `fermerModale` au bouton « Fermer » pour masquer la modale lorsqu’on n’en a plus besoin.

On ajoute ensuite le bloc `return` à l’intérieur du composant `MonEcran` pour définir l’affichage et le comportement de la modale.

```jsx
return (
    <View>
      <Button title="Ouvrir la modale" onPress={() => setModaleVisible(true)} />

      <Modal
        visible={modaleVisible}
        transparent
        animationType="fade"
        onRequestClose={fermerModale}
      >
        <View>
          <Text>Le contenu a afficher dans la modale, peut etre un peu n'importe quoi</Text>
          <Button title="Fermer" onPress={fermerModale} />
        </View>
      </Modal>
    </View>
);
```
Le premier bouton ouvre la modale en faisant passer `modaleVisible` de `false` à `true`. La propriété `visible` reçoit cette valeur. La propriété `animationType` est built-in dans l'import Modale, et dans cet exmplem est réglée sur `slide`. Elle fait slide la modale dans l'écran.

La propriété `transparent` laisse voir l’écran derrière la modale. Sur Android, `onRequestClose` appelle `fermerModale` lorsqu’on utilise le bouton ou le geste de retour. La fonction remet alors `modaleVisible` à `false`.

## Exemple avec ma modale

Dans mon composant [AAccount.tsx](../components/AAccount.tsx), la modale permet de saisir le montant d’un dépôt.

```tsx
import { Button, Modal, TextInput, StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';

...

const AAccount = ({ account, onAddFunds }: AAccountProps) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [amountAdded, setAmountAdded] = useState('');

  const closeModal = () => {
    setModalVisible(false); ............................... La fermture de la modale
  };

  const handleAddFunds = () => {
    const amount = Number(amountAdded);
    // Ici j'ajoute les fonds et ferme la modale une fois l'ajout fait.
    onAddFunds(amount);                                     
    closeModal();
  };

  return (
    <View style={styles.account}>
      <Text style={styles.name}>{account.number ?? account.id}</Text>
      <Text>Solde : {account.balance.toFixed(2)}</Text>
      <Button
        title="Ajouter des fonds"
        color="#15803d"
        onPress={() => setModalVisible(true)} .............. Activation de la modale 
      />

      // La modale s’affiche en glissant. Sur Android, l’action Retour la ferme avec onRequestClose.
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
            placeholder="Ex. 25,50"
            keyboardType="decimal-pad"
            value={amountAdded}
            onChangeText={setAmountAdded}
          />

          <Button title="Confirmer" color="#15803d" onPress={handleAddFunds} /> 
          <Button title="Annuler" color="#ff6b16" onPress={closeModal} /> 
        </View>
      </Modal>
    </View>
  );
};
```
Le bouton « Ajouter des fonds » ouvre la modale. Le bouton « Confirmer » appelle `handleAddFunds`, qui ajoute le montant saisi puis ferme la modale. Le bouton « Annuler » appelle directement `closeModal`.

#

La mise en page de la [doc initiale ](./DocModaleInitiale.md) a été amelioré avec l'AI dans la convo :
https://chatgpt.com/s/cx_6b07c6c97e8c81919dc5ed544226fbd2