import React, { useEffect, useCallback, useRef, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Animated, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadow } from '../../constants/theme';
import { Icon } from '../../components/ui/Icon';
import { useUser } from '../../context/UserContext';
import { markRead, markAllRead } from '../../services/api';
import type { AppNotification } from '../../constants/types';

const CFG: Record<string, { bg: string; color: string; icon: string }> = {
  points: { bg: Colors.primaryLight, color: Colors.primary, icon: 'star' },
  streak: { bg: Colors.amberLight, color: Colors.amber, icon: 'trending-up' },
  reward: { bg: '#F3E5F5', color: '#9C27B0', icon: 'gift' },
  info:   { bg: Colors.blueLight, color: Colors.blue, icon: 'info' },
  alert:  { bg: Colors.redLight, color: Colors.red, icon: 'alert-circle' },
};

export default function NotificationsScreen() {
  const { notifications, refreshNotifications } = useUser();
  const [refreshing, setRefreshing] = React.useState(false);

  // Sécurité : s'assurer que notifications est toujours un tableau
  const safeNotifs = useMemo(() => notifications || [], [notifications]);
  
  useEffect(() => { 
    refreshNotifications(); 
  }, []);

  const onRefresh = useCallback(async () => { 
    setRefreshing(true); 
    await refreshNotifications(); 
    setRefreshing(false); 
  }, [refreshNotifications]);

  // Correction : utiliser la propriété isRead (standard backend)
  const unread = safeNotifs.filter(n => !n.isRead).length;

  const handleMarkRead = async (id: string) => {
    try {
      await markRead(id);
      await refreshNotifications(); // On rafraîchit pour synchroniser le contexte
    } catch (e) {
      console.error(e);
    }
  };

  const handleMarkAll = async () => {
    try {
      await markAllRead();
      await refreshNotifications();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.header}>
        <View>
          <Text style={s.title}>Notifications</Text>
          {unread > 0 && <Text style={s.sub}>{unread} non lue{unread > 1 ? 's' : ''}</Text>}
        </View>
        {unread > 0 && (
          <TouchableOpacity style={s.markAllBtn} onPress={handleMarkAll}>
            <Text style={s.markAllTxt}>Tout lire</Text>
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={safeNotifs}
        keyExtractor={n => n.id.toString()}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
        contentContainerStyle={{ paddingBottom: 40 }}
        ListEmptyComponent={() => (
          <View style={s.empty}>
            <Icon name="bell-off" size={48} color={Colors.border} />
            <Text style={s.emptyTitle}>Aucune notification</Text>
            <Text style={s.emptyDesc}>Vous serez notifié ici lors des validations et récompenses.</Text>
          </View>
        )}
        renderItem={({ item, index }) => {
          const showDate = index === 0 || safeNotifs[index - 1].date !== item.date;
          return (
            <>
              {showDate && (
                <View style={s.dateRow}>
                  <View style={s.dateLine} />
                  <Text style={s.dateLbl}>{item.date}</Text>
                  <View style={s.dateLine} />
                </View>
              )}
              <NotifCard notif={item} onPress={() => handleMarkRead(item.id)} />
            </>
          );
        }}
      />
    </SafeAreaView>
  );
}

function NotifCard({ notif, onPress }: { notif: AppNotification; onPress: () => void }) {
  const cfg = CFG[notif.type] || CFG.info;
  const slideX = useRef(new Animated.Value(notif.isRead ? 0 : 5)).current;
  const opacity = useRef(new Animated.Value(notif.isRead ? 0.6 : 1)).current;

  const handlePress = () => {
    if (!notif.isRead) {
      Animated.parallel([
        Animated.timing(slideX, { toValue: 0, duration: 300, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.6, duration: 300, useNativeDriver: true }),
      ]).start();
      onPress();
    }
  };

  return (
    <TouchableOpacity onPress={handlePress} activeOpacity={0.75}>
      <Animated.View style={[
        s.card, 
        !notif.isRead && s.cardUnread, 
        { transform: [{ translateX: slideX }] }
      ]}>
        {!notif.isRead && (
          <View style={[s.unreadBar, { backgroundColor: cfg.color }]} />
        )}
        
        <View style={[s.iconWrap, { backgroundColor: cfg.color + '20' }]}>
          <Icon name={cfg.icon} size={20} color={cfg.color} />
        </View>

        <View style={s.cardContent}>
          <View style={s.cardTop}>
            <Text style={[s.cardTitle, !notif.isRead && s.cardTitleUnread]} numberOfLines={1}>
              {notif.title}
            </Text>
            {!notif.isRead && <View style={s.unreadDot} />}
          </View>
          <Text style={s.cardMsg} numberOfLines={2}>{notif.message}</Text>
          <Text style={s.cardDate}>{notif.date}</Text>
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  safe:      { flex: 1, backgroundColor: Colors.background },
  header:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: Colors.white, paddingHorizontal: Spacing.md, paddingTop: Spacing.md, paddingBottom: Spacing.sm },
  title:     { fontSize: 22, fontWeight: '800', color: Colors.textDark },
  sub:       { fontSize: 12, color: Colors.primary, fontWeight: '600', marginTop: 1 },
  markAllBtn:{ backgroundColor: Colors.primaryLight, borderRadius: Radius.full, paddingHorizontal: 14, paddingVertical: 6 },
  markAllTxt:{ fontSize: 12, color: Colors.primary, fontWeight: '700' },
  dateRow:   { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, gap: 8 },
  dateLine:  { flex: 1, height: 1, backgroundColor: Colors.border },
  dateLbl:   { fontSize: 11, fontWeight: '700', color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.5 },
  card:      { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: Colors.white, marginHorizontal: Spacing.md, marginBottom: 8, borderRadius: Radius.md, padding: Spacing.md, gap: Spacing.sm, position: 'relative', ...Shadow.sm },
  cardUnread:{ shadowColor: Colors.primary, shadowOpacity: 0.1 },
  unreadBar: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, borderTopLeftRadius: Radius.md, borderBottomLeftRadius: Radius.md },
  iconWrap:  { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  cardContent:{ flex: 1 },
  cardTop:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 },
  cardTitle: { fontSize: 14, fontWeight: '600', color: Colors.textDark, flex: 1 },
  cardTitleUnread:{ fontWeight: '800', color: Colors.black },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primary, marginLeft: 6 },
  cardMsg:   { fontSize: 13, color: Colors.textMuted, lineHeight: 18, marginBottom: 4 },
  cardDate:  { fontSize: 11, color: Colors.textMuted },
  empty:     { alignItems: 'center', paddingTop: 100, paddingHorizontal: Spacing.xl },
  emptyTitle:{ fontSize: 18, fontWeight: '700', color: Colors.textDark, marginTop: Spacing.md },
  emptyDesc: { fontSize: 14, color: Colors.textMuted, textAlign: 'center', lineHeight: 21, marginTop: 6 },
});