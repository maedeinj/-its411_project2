import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

export default function Menu() {
  const router = useRouter();
  const [itemName, setItemName] = useState('');
  const [itemDescription, setItemDescription] = useState('');
  const [itemTag, setItemTag] = useState('');
  const [message, setMessage] = useState('');
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [items, setItems] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = auth().onAuthStateChanged(user => {
      if (user) {
        setUserEmail(user.email);

        firestore()
          .collection('items')
          .where('createdBy.uid', '==', user.uid)
          .onSnapshot(snapshot => {
            const userItems = snapshot?.docs?.map(doc => ({
              id: doc.id,
              ...doc.data(),
            })) ?? [];
            setItems(userItems);
          });
      } else {
        router.replace('/');
      }
    });

    return unsubscribe;
  }, []);

  function openFormForEdit(item: any) {
    setItemName(item.name);
    setItemDescription(item.description);
    setItemTag(item.tag);
    setEditingItemId(item.id);
    setShowForm(true);
  }

  async function handleSubmit() {
    if (!itemName || !itemDescription || !itemTag) {
      setMessage('Please fill out all fields.');
      return;
    }

    const currentUser = auth().currentUser;

    try {
      if (editingItemId) {
        await firestore().collection('items').doc(editingItemId).update({
          name: itemName,
          description: itemDescription,
          tag: itemTag,
        });
        setMessage(`Item "${itemName}" updated successfully!`);
      } else {
        await firestore().collection('items').add({
          name: itemName,
          description: itemDescription,
          tag: itemTag,
          createdBy: {
            uid: currentUser?.uid,
            email: currentUser?.email,
          },
          createdAt: firestore.FieldValue.serverTimestamp(),
        });
        setMessage(`Item "${itemName}" submitted successfully!`);
      }

      setItemName('');
      setItemDescription('');
      setItemTag('');
      setEditingItemId(null);
      setShowForm(false);
    } catch (error: any) {
      setMessage(`Error: ${error.message}`);
    }
  }

  function confirmDelete(itemId: string) {
    Alert.alert(
      'Delete Item',
      'Are you sure you want to delete this item?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => handleDelete(itemId),
        },
      ],
      { cancelable: true }
    );
  }

  async function handleDelete(itemId: string) {
    try {
      await firestore().collection('items').doc(itemId).delete();
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.subtitle}>Logged in as {userEmail}</Text>

        {/* Add Item section with just the plus icon and text */}
        <TouchableOpacity
          style={styles.addItemContainer}
          onPress={() => setShowForm(true)}
        >
          <Text style={styles.plusIcon}>＋</Text>
          <Text style={styles.addItemText}>Add New Item</Text>
        </TouchableOpacity>

        <Modal
          visible={showForm}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setShowForm(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>
                {editingItemId ? 'Edit Item' : 'Add New Item'}
              </Text>

              <TextInput
                style={styles.input}
                placeholder="Item Name"
                placeholderTextColor="#888"
                value={itemName}
                onChangeText={setItemName}
              />
              <TextInput
                style={styles.input}
                placeholder="Item Description"
                placeholderTextColor="#888"
                value={itemDescription}
                onChangeText={setItemDescription}
              />
              <TextInput
                style={styles.input}
                placeholder="Item Tag"
                placeholderTextColor="#888"
                value={itemTag}
                onChangeText={setItemTag}
              />

              {message ? <Text style={styles.message}>{message}</Text> : null}

              <TouchableOpacity style={styles.button} onPress={handleSubmit}>
                <Text style={styles.buttonText}>
                  {editingItemId ? 'Update' : 'Submit'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.button, styles.secondaryButton]}
                onPress={() => {
                  setShowForm(false);
                  setEditingItemId(null);
                  setItemName('');
                  setItemDescription('');
                  setItemTag('');
                  setMessage('');
                }}
              >
                <Text style={[styles.buttonText, styles.secondaryButtonText]}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        <Text style={styles.sectionTitle}>Your Items</Text>
        {items.length === 0 ? (
          <Text style={styles.noItems}>No items submitted yet.</Text>
        ) : (
          <View style={styles.itemsContainer}>
            {items.map(item => (
              <View key={item.id} style={styles.itemCard}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemDescription}>{item.description}</Text>
                <Text style={styles.itemTag}>#{item.tag}</Text>

                <View style={styles.cardActions}>
                  <TouchableOpacity
                    style={styles.cardButton}
                    onPress={() => openFormForEdit(item)}
                  >
                    <Text style={styles.cardButtonText}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.cardButton, styles.deleteButton]}
                    onPress={() => confirmDelete(item.id)}
                  >
                    <Text style={[styles.cardButtonText, styles.deleteButtonText]}>
                      Delete
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        <TouchableOpacity
          style={[styles.button, styles.logoutButton]}
          onPress={() => auth().signOut().then(() => router.replace('/'))}
        >
          <Text style={styles.buttonText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#eaf9e2' }, // Light green background
  scrollContent: { padding: 20, paddingBottom: 40 },
  subtitle: {
    fontSize: 18,
    color: '#2a9d8f', // Teal color for subtitle
    textAlign: 'center',
    marginBottom: 20,
  },

  // Add New Item Section (Just the icon and text)
  addItemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 30,
    justifyContent: 'center',
  },
  plusIcon: {
    fontSize: 40,
    color: '#264653', // Dark green icon
    marginRight: 10,
  },
  addItemText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#264653', // Dark green text
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 16,
    width: '90%',
    maxWidth: 420,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '600',
    color: '#264653',
    textAlign: 'center',
    marginBottom: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: '#264653',
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    fontSize: 16,
    color: '#333',
    backgroundColor: '#fafafa',
  },
  message: { color: '#e63946', textAlign: 'center', marginBottom: 15 },
  button: {
    backgroundColor: '#264653',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    alignItems: 'center',
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  secondaryButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#264653',
  },
  secondaryButtonText: { color: '#264653' },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 10,
    color: '#264653',
  },
  itemsContainer: {
    marginBottom: 20,
  },
  itemCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 5,
  },
  itemName: { fontSize: 18, fontWeight: '600', color: '#264653' },
  itemDescription: { fontSize: 14, color: '#666' },
  itemTag: { fontSize: 14, color: '#264653' },
  cardActions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  cardButton: {
    backgroundColor: '#264653',
    padding: 8,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardButtonText: { color: '#fff', fontSize: 14 },
  deleteButton: {
    backgroundColor: '#e63946',
  },
  deleteButtonText: { color: '#fff' },
  noItems: { textAlign: 'center', color: '#888', fontSize: 16, marginBottom: 20 },
  logoutButton: {
    backgroundColor: '#f1f8f6',
    borderWidth: 1,
    borderColor: '#264653',
  },
});

