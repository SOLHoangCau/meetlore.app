// Tải file về: trên web tạo file tải xuống; trên điện thoại mở bảng chia sẻ để lưu vào Tệp, gửi email hoặc Zalo.
import { Platform, Share } from 'react-native';

export async function saveText(name: string, text: string, mime = 'text/csv') {
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([text], { type: `${mime};charset=utf-8` }));
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
    return;
  }
  await Share.share({ title: name, message: text });
}

/** Xuất PDF từ HTML. Web: mở hộp thoại in, chọn "Lưu thành PDF". Điện thoại: tạo file PDF rồi mở bảng chia sẻ để lưu. */
export async function savePdf(name: string, html: string) {
  if (Platform.OS === 'web') {
    const w = window.open('', '_blank'); if (!w) throw new Error('popup_blocked');
    w.document.open(); w.document.write(html); w.document.close(); w.document.title = name; setTimeout(() => w.print(), 300);
    return;
  }
  const Print = await import('expo-print'); const Sharing = await import('expo-sharing');
  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: name });
}

/** Đọc nội dung một file người dùng vừa chọn (CSV). */
export async function readPicked(uri: string, file?: File | null): Promise<string> {
  if (file && typeof file.text === 'function') return file.text();
  return (await fetch(uri)).text();
}
