import TextInputUi from "@/components/ui/TextInputUi";
import TextUi from "@/components/ui/TextUi";
import data from "@/configs/dream_book_data.json";
import useColor from "@/hooks/useColor";
import { PADDING_PAGE } from "@/theme/layout";
import analytics from '@react-native-firebase/analytics';
import { useEffect, useMemo, useState } from "react";
import {
  StyleSheet,
  View,
  VirtualizedList
} from "react-native";

type DreamItem = {
  keyword: string;
  numbers: string;
};

function DreamBook() {
  const color = useColor();
  const [search, setSearch] = useState("");

  useEffect(() => {
    analytics().logScreenView({
      screen_name: 'DreamBookScreen',
    });
  }, [])

  // Filter data
  const filteredData: DreamItem[] = useMemo(() => {
    if (!search.trim()) return data as DreamItem[];

    const key = search.toLowerCase();
    return (data as DreamItem[]).filter(
      item =>
        item.keyword.toLowerCase().includes(key) ||
        item.numbers.includes(key)
    );
  }, [search]);

  const getItem = (_: DreamItem[], index: number) => filteredData[index];
  const getItemCount = () => filteredData.length;

  const renderItem = ({ item }: { item: DreamItem }) => {
    return (
      <View style={[styles.item, { borderBottomColor: color.borderColor }]}>
        <TextUi style={[styles.keyword]}>
          {item.keyword}
        </TextUi>
        <TextUi style={[styles.number, { color: color.primary }]}>
          {item.numbers}
        </TextUi>
      </View>
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: color.bg }]}>
      <TextInputUi
        placeholder="Tìm kiếm từ khoá: bò, gà, ăn cỗ..."
        value={search}
        onChangeText={setSearch}
        style={{ margin: PADDING_PAGE }}
      />

      <VirtualizedList
        data={filteredData}
        initialNumToRender={20}
        windowSize={10}
        maxToRenderPerBatch={20}
        updateCellsBatchingPeriod={50}
        keyExtractor={(item, index) => `${item.keyword}-${index}`}
        getItemCount={getItemCount}
        getItem={getItem}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  list: {
    paddingHorizontal: PADDING_PAGE,
    paddingBottom: PADDING_PAGE,
  },
  item: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  keyword: {
    flex: 1,
  },
  number: {
    fontWeight: "600",
  },
});


export default DreamBook;
