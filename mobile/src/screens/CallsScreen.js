import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  StyleSheet,
  Modal,
} from 'react-native';

export default function CallsScreen({ navigation }) {
  const [calls, setCalls] = useState([
    {
      id: '1',
      user: { name: 'Alice', avatar: null },
      type: 'voice',
      direction: 'incoming',
      date: new Date().toISOString(),
      duration: '5:32',
    },
    {
      id: '2',
      user: { name: 'Bob', avatar: null },
      type: 'video',
      direction: 'outgoing',
      date: new Date().toISOString(),
      duration: '12:45',
    },
    {
      id: '3',
      user: { name: 'Dev Team', avatar: null },
      type: 'voice',
      direction: 'missed',
      date: new Date().toISOString(),
      duration: null,
    },
  ]);

  const [modalVisible, setModalVisible] = useState(false);
  const [selectedCall, setSelectedCall] = useState(null);

  function renderCallItem({ item }) {
    const isMissed = item.direction === 'missed';
    const directionIcon =
      item.direction === 'incoming' ? '↓' : item.direction === 'outgoing' ? '↑' : '×';

    return (
      <TouchableOpacity
        style={styles.callItem}
        onPress={() => {
          setSelectedCall(item);
          setModalVisible(true);
        }}
      >
        <Image
          source={require('../../image/logo.png')}
          style={styles.avatar}
        />
        <View style={styles.callInfo}>
          <Text style={[styles.callName, isMissed && styles.missedText]}>
            {item.user.name}
          </Text>
          <Text style={styles.callMeta}>
            {directionIcon} {item.type} call • {formatDate(item.date)}
          </Text>
        </View>
        {item.duration && (
          <Text style={styles.callDuration}>{item.duration}</Text>
        )}
        <TouchableOpacity
          style={[
            styles.callBackButton,
            item.type === 'video' ? styles.videoButton : styles.voiceButton,
          ]}
          onPress={() => startCall(item.user, item.type)}
        >
          <Text style={styles.callBackText}>
            {item.type === 'video' ? '📹' : '📞'}
          </Text>
        </TouchableOpacity>
      </TouchableOpacity>
    );
  }

  function formatDate(dateStr) {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now - date;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (days === 1) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  }

  function startCall(user, type) {
    setModalVisible(false);
    // Navigate to call screen or initiate call
    console.log(`Starting ${type} call with ${user.name}`);
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Call History</Text>
        <TouchableOpacity
          style={styles.newCallButton}
          onPress={() => setModalVisible(true)}
        >
          <Text style={styles.newCallButtonText}>New Call</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={calls}
        renderItem={renderCallItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
      />

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {selectedCall ? selectedCall.user.name : ''}
            </Text>
            <Text style={styles.modalSubtitle}>
              {selectedCall?.duration || 'No duration'}
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.voiceButton]}
                onPress={() => selectedCall && startCall(selectedCall.user, 'voice')}
              >
                <Text style={styles.modalButtonText}>📞 Voice</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.videoButton]}
                onPress={() => selectedCall && startCall(selectedCall.user, 'video')}
              >
                <Text style={styles.modalButtonText}>📹 Video</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setModalVisible(false)}
            >
              <Text style={styles.closeButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#313338',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#2b2d31',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#f2f3f5',
  },
  newCallButton: {
    backgroundColor: '#5865f2',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  newCallButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  listContent: {
    padding: 8,
  },
  callItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2b2d31',
    padding: 12,
    marginVertical: 4,
    borderRadius: 8,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  callInfo: {
    flex: 1,
    marginLeft: 12,
  },
  callName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#f2f3f5',
  },
  missedText: {
    color: '#da373c',
  },
  callMeta: {
    fontSize: 13,
    color: '#b5bac1',
    marginTop: 2,
  },
  callDuration: {
    fontSize: 13,
    color: '#23a559',
    marginRight: 8,
  },
  callBackButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  voiceButton: {
    backgroundColor: '#23a559',
  },
  videoButton: {
    backgroundColor: '#5865f2',
  },
  callBackText: {
    fontSize: 18,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#2b2d31',
    borderRadius: 16,
    padding: 24,
    width: '85%',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#f2f3f5',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#b5bac1',
    marginBottom: 24,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 16,
  },
  modalButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  modalButtonText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
  },
  closeButton: {
    padding: 12,
    width: '100%',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 15,
    color: '#b5bac1',
  },
});
