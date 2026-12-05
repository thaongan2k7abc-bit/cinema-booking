import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "./models/User.js";
import Movie from "./models/Movie.js";
import Room from "./models/Room.js";
import Showtime from "./models/Showtime.js";
import Booking from "./models/Booking.js";

await mongoose.connect(process.env.MONGO_URI);

await Promise.all([
  User.deleteMany(),
  Movie.deleteMany(),
  Room.deleteMany(),
  Showtime.deleteMany(),
  Booking.deleteMany(),
]);

// Người dùng (mật khẩu đều là 123456)
const hash = await bcrypt.hash("123456", 10);
await User.create([
  { name: "Admin", email: "admin@cinema.com", password: hash, role: "admin" },
  {
    name: "Thành viên A",
    email: "a@cinema.com",
    password: hash,
    role: "member",
  },
  {
    name: "Thành viên B",
    email: "b@cinema.com",
    password: hash,
    role: "member",
  },
]);

// Phòng chiếu: sơ đồ ghế sẽ được sinh từ rows và seatsPerRow
const rooms = await Room.create([
  { name: "Phòng 1", rows: 8, seatsPerRow: 10, vipRows: ["E", "F"] },
  { name: "Phòng 2", rows: 6, seatsPerRow: 8, vipRows: ["D"] },
]);

// Phim
const movies = await Movie.create([
  {
  "title": "JUMANJI: THẾ GIỚI ĐẢO CHIỀU",
  "description": "Giáng sinh năm nay, Dwayne Johnson, Kevin Hart, Jack Black và Karen Gillan sẽ tái hợp trong JUMANJI: THẾ GIỚI ĐẢO CHIỀU, phần phim cuối cùng khép lại bộ ba phiêu lưu hành động hài hước được yêu mến trên toàn thế giới. Các anh hùng của chúng ta từng nhiều lần thoát khỏi khu rừng Jumanji đầy hiểm nguy, nhưng lần này, Jumanji vượt khỏi màn hình máy chơi game, mang sự hỗn loạn tràn vào thế giới thực của chúng ta.",
  "genres": [
    "Hài",
    "Hành động",
    "Phiêu lưu"
  ],
  "duration": 100,
  "posterUrl": "https://kenh14cdn.com/thumb_w/660/2019/12/16/1ganvueq9hlxwd9gil5iaq-15764674923432089353080.jpeg",
  "trailerUrl": "https://www.youtube.com/watch?v=lfj8XztkIXA",
  "status": "now_showing",
  },
  {
  "title": "KỶ BĂNG HÀ: ĐIỂM BÙNG NỔ",
  "description": " Hành trình đưa cả đàn tiến sâu vào vùng núi lửa đang hoạt động, ngập tràn dung nham và những khu vực chưa từng khám phá của Thế giới Bị mất (Lost World) với nhiều khủng long nguy hiểm",
  "genres": [
    "Hài",
    "Hoạt hình",
    "Phiêu lưu"
  ],
  "duration": 100,
  "posterUrl": "https://cdn.galaxycine.vn/media/2026/10/15/ice-age-750_1792037206363.jpg",
  "trailerUrl": "https://www.youtube.com/watch?v=vlRtcKcZzpk",
  "status": "now_showing",
  },
  {
  "title": "YÊU SAI YÊU LẠI!",
  "description": "Phim xoay quanh chuyện tình nhiều cung bậc từ ngọt ngào đến tan vỡ và hàn gắn giữa Dương (Đỗ Nhật Hoàng) và Nhã (Mie).",
  "genres": [
    "Gia đình",
    "Hài",
    "Tình cảm"
  ],
  "duration": 95,
  "posterUrl": "https://ss-images.saostar.vn/wp700/2026/10/22/pc/1792636933184/165f694b-6e19-4e50-b1bb-dd1e82598541.png",
  "trailerUrl": "https://www.youtube.com/watch?v=Iwc7NRCW-ss",
  "status": "now_showing",
  },
  {
  "title": "THÁM TỬ KIÊN: LỜI NGUYỀN HOÀNG KIM",
  "description": "Khi điều tra cái chết bí ẩn tại tửu lầu Thanh Trúc, Thám Tử Kiên vô tình phát hiện một lời nguyền man rợ đang khiến cả kinh thành nhuốm máu. Đằng sau lời nguyền đó là một sứ mệnh mà Kiên cũng chưa từng nghĩ đến. ",
  "genres": [
    "Trinh thám",
    "Cổ trang",
    "Kinh dị",
    "Tâm lý"
  ],
  "duration": 120,
  "posterUrl": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSvaZjanOvfJCvxt52-0r3zBM7L_UCjHhaXEbNIl2PQpw&s=10",
  "trailerUrl": "https://www.youtube.com/watch?v=Ti1ufFrgnn8&t=29s",
  "status": "now_showing"
  },
  {
   "title": "BÓNG NGƯỜI BÊN SÔNG",
  "description": "Ba anh chị em có chuyến đi thuyền trên một con sông hẻo lánh để rải tro cốt của người cha quá cố, nhưng bất ngờ rơi vào tầm ngắm của những kẻ sát nhân đeo mặt nạ và phải chiến đấu để sinh tồn.",
  "genres": [
    "Kinh dị",
    "Giật gân"
  ],
  "duration": 90,
  "posterUrl": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQUFAXqsdYI650kqRme0ZuD12oXNg4v5XYuJqQpq2MerNcJF5j5PbhNYaH8&s=10",
  "trailerUrl": "https://www.youtube.com/watch?v=gthodoZCvac",
  "status": "now_showing"
  },
  {
    "title": "ĐIỀU CÒN LẠI",
  "description": "Khi Tate Gordon, một kiến trúc sư sống khép kín, chuyển đến một thị trấn ven biển nhỏ để hoàn thành dự án mới nhất, anh tình cờ gặp một cô gái trẻ đầy cuốn hút. Sự xuất hiện của cô khiến Tate dần bước ra khỏi vỏ bọc của mình, nhưng cũng đưa anh vào trung tâm của một bí ẩn chết chóc đang bao trùm thị trấn.",
  "genres": [
    "Hồi hộp",
    "Tâm lý",
    "Lãng mạn"
  ],
  "duration": 93,
  "posterUrl": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcROPklKKxjjEM3CE7kZovZj4E58I9FEF-qGTEV2FO0R0XxLJRIBLUl51LFU&s=10",
  "trailerUrl": "https://www.youtube.com/watch?v=MxMC4tVTjy8",
  "status": "now_showing"
  },
  {
   "title": "HOÀNG HẬU CUỐI CÙNG",
  "description": " Kịch bản phim sẽ xoay quanh thời gian sống kéo dài 10 năm trong Cấm thành của Hoàng hậu Nam Phương và cuộc hôn nhân với vua Bảo Đại. Đây là mốc thời gian nhiều biến động thời đại. Đặc biệt gắn liền với sự kiện vua Bảo Đại thoái vị.",
  "genres": [
    "Lãng mạn",
    "Lịch sử",
    "Gỉa tưởng",
    "Chính kịch"
  ],
  "duration": 90,
  "posterUrl": "https://photo-baomoi.bmcdn.me/w500_r1/2026_07_08_329_55566607/11b0740a2541cc1f9550.jpg",
  "trailerUrl": "https://www.youtube.com/watch?v=4mmZHyu-jps",
  "status": "now_showing"
  },
  {
  title: "GODZILLA MINUS ZERO",
    description: "Chiến tranh đã đưa Nhật Bản về con số 0, Godzilla đã kéo con số ấy lao dốc xuống số âm. Đã hai năm kể từ cuộc chiến, đất nước đang đấu tranh để phục hồi và họ cuối cùng đã lấy lại được cuộc sống thường nhật. Ngay khi nhân loại cố bám giữ sự yên bình mong manh vừa giành lại được, thì...",
    genres: ["Hành động", "Khoa học viễn tưởng", "Kinh dị"],
    duration: 135,
    posterUrl: "https://image.tmdb.org/t/p/original/rEn9ioUXknS2HFMcWbEYKLHimUw.jpg",
    trailerUrl: "https://www.youtube.com/watch?v=-HhqsE1gK38",
    status: "now_showing",
  },
  {
    title: "GẶP GỠ THÔNG GIA: DÂU MỚI TRÌNH LÀNG",
    description: "Olivia Jones (Ariana Grande) là vận động viên ba môn phối hợp và là bạn gái của con trai Greg (Ben Stiller). Khi ra mắt gia đình Focker, cô phải vượt qua màn kiểm tra quen thuộc với máy nói dối. Dù tạo được thiện cảm với ông Jack (Robert De Niro) và làm khuấy đảo không khí gia đình, Olivia vẫn cần chứng minh sự đáng tin cậy để được chấp nhận làm dâu tương lai.",
    genres: ["Hài", "Lãng mạn"],
    duration: 100,
    posterUrl: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ3WV82MEwHBQC6JasSvzp67LdY_qz0p3CsiNrXBanUiQ&s=10",
    trailerUrl: "https://www.youtube.com/watch?v=QJ_xJdSLqyk",
    status: "now_showing",
  },
  {
    title: "WILDWOOD: LỜI TIÊN TRI CỦA KHU RỪNG",
    description: "Em trai bị đàn quạ bắt cóc vào khu rừng phép thuật Wildwood, Prue McKeel cùng bạn Curtis dấn thân giải cứu. Giữa vùng đất kỳ ảo nơi muôn loài biết nói và thế lực đen tối trỗi dậy, Prue khám phá sức mạnh của mình để cứu em và bảo vệ khu rừng.",
    genres: ["Hoạt hình", "Phiêu lưu", "Thần thoại"],
    duration: 130,
    posterUrl: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRDlDAMtuPh1_AyFg7Q4KQuj9oaVw7PCIg1metKlUFVkA&s=10",
    trailerUrl: "https://www.youtube.com/watch?v=lWmsmtTJdls",
    status: "now_showing",
  },
  {
    title: "ĐƠN HÀNG MA ÁM",
    description: "Một nhóm sinh viên nhận được những kiện hàng bí ẩn không rõ nguồn gốc. Tò mò mở ra, cơn ác mộng bắt đầu: những cái chết kỳ dị liên tiếp xảy ra. Giữa vòng xoáy nghi kỵ, họ nhận ra mỗi lần nhận hàng đều có thể dẫn đến cái chết. Ai là kẻ giật dây?",
    genres: ["Kinh dị", "Giật gân", "Bí ẩn"],
    duration: 90,
    posterUrl: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRC0gH9wqpt1h7xhUtPj7y-SFP0XBG230ntz19g2Z4VJg&s=10",
    trailerUrl: "https://www.youtube.com/watch?v=WSAtpsP7DFg",
    status: "now_showing",
  },
  {
    title: "DUNE 3: HÀNH TINH CÁT",
    description: "Gần hai thập kỷ sau khi lên ngôi, Hoàng đế Paul Atreides đối mặt hậu quả từ sự cai trị của mình. Bị ám ảnh bởi viễn cảnh Đế chế sụp đổ, Paul bị cuốn vào âm mưu hủy diệt mà trung tâm là Chani, và phải đánh đổi bằng định mệnh của những người thân yêu.",
    genres: ["Khoa học viễn tưởng", "Hành động", "Phiêu lưu", "Sử thi", "Gỉa tưởng"],
    duration: 120,
    posterUrl: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQZnGftWMdo0TenPnDuM2NWwv2Wdxzb_PmAZrlzFophDQ&s=10",
    trailerUrl: "https://www.youtube.com/watch?v=CrDDatdCtUk",
    status: "now_showing",
  },
  {
    title: "PORORO: GIẢI CỨU LÂU ĐÀI BÁNH KẸO",
    description: "Phim kể về chuyến phiêu lưu của Pororo và hội bạn thân nhằm giải cứu Giáng sinh và vương quốc bánh kẹo khỏi nguy cơ biến mất và lời nguyền socola.",
    genres: ["Hoạt hình", "Phiêu lưu", "Gia đình", "Gỉa tưởng"],
    duration: 70,
    posterUrl: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRinsWm3GisM9aRRhuEP-rgqbpv8a7W4Hmy1ZmejqusyA&s",
    trailerUrl: "https://www.youtube.com/watch?v=q_BVzkiv7Wg",
    status: "now_showing",
  },
  {
   "title": "NGƯỜI MẸ XẤU",
  "description": "Câu chuyện kể về hành trình đầy éo le và khốc liệt của hai mẹ con bị xếp vào thành phần “bất hảo” trong xã hội. Khi người con muốn hoàn lương, một ân oán của người mẹ khiến anh phải bước vào trận chiến dữ dội nhất.",
  "genres": [
    "Hành động",
    "Tâm lý",
    "Gia đình"
  ],
  "duration": 120,
  "posterUrl": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS1EByVQM3BRBU1YgYyaHY1nVzVE2YKjQo6LMhzVySBJh2pBUwy398_sa_p&s=10",
  "trailerUrl": "youtube.com/watch?v=QLm7mOWij8s&source_ve_path=OTY3MTQ&embeds_referring_euri=https%3A%2F%2Fwww.cgv.vn%2F",
  "status": "coming_soon"
  },
  {
   "title": "ANGRY BIRDS 3",
  "description": "Phim xoay quanh hành trình Red cùng Silver nuôi dạy ba đứa con nhỏ và đối mặt với hiểm họa đe dọa phá hủy Đảo Chim.",
  "genres": [
    "Hoạt hình",
    "Hài",
    "Gia đình",
    "Phiêu lưu"
  ],
  "duration": 120,
  "posterUrl": "https://image.tmdb.org/t/p/original/bO4mlRlTbbzzCzyTtpBOY5jTliv.jpg",
  "trailerUrl": "youtube.com/watch?v=emSNzuP31OI&source_ve_path=OTY3MTQ&embeds_referring_euri=https%3A%2F%2Fwww.cgv.vn%2F",
  "status": "coming_soon"
  },
  {
   "title": "WERWULF MA SÓI",
  "description": "Phim xoay quanh một con quái vật đe dọa sự an nguy của một gia đình và dân làng.",
  "genres": [
    "Kinh dị"
  ],
  "duration": 120,
  "posterUrl": "https://static-cgv.vncdn.vn/media/catalog/product/cache/1/image/c5f0a1eff4c394a251036189ccddaacd/w/e/wer_teaser_470x700.jpg",
  "trailerUrl": "https://www.youtube.com/watch?v=m-Oafl9RRa8",
  "status": "coming_soon"
  },
  {
    title: "AVENGERS: NGÀY TẬN THẾ",
    description: "Doomsday theo chân những người hùng được yêu mến đến từ ba vũ trụ khác nhau, khi họ bị cuốn vào một hành trình va chạm sinh tử và phải đối mặt với một mối đe dọa mang tính sống còn chưa từng có trong lịch sử.",
    genres: ["Hành động", "Phiêu lưu", "Khoa học giả tưởng"],
    duration: 150,
    posterUrl: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQTM-YNHNjM7lcDS7xKol2cmDBYu1NMnN8pR6ApP2E4y0g70Q4jRz3OYGIl&s=10",
    trailerUrl: "https://www.youtube.com/watch?v=jZMjK1Y1Fv0",
    status: "coming_soon",
  },
  {
    title: "NGƯỜI MỘT NHÀ",
    description: "Ông bố đơn thân Jung-gu (Ryu Seung-ryong) vừa phát hiện con gái bị bạo lực học đường thì bi kịch lại ập đến: con bị vu oan là hung thủ giết bạn thân. Quyết tìm ra sự thật để đưa con về nhà, ông phát hiện bí mật kinh hoàng trong quá khứ gia đình.",
    genres: ["Gia đình", "Chính kịch", "Tội phạm"],
    duration: 110,
    posterUrl: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQxz8sdR4KpuNNYNCrYA-esEqmubsEdlXOXJEXypGdcLA&s",
    trailerUrl: "https://www.youtube.com/watch?v=HFHxucHJMWg",
    status: "coming_soon",
  },
  {
    title: "HẬU DUỆ MÁU VÀ XƯƠNG",
    description: "Lấy bối cảnh tại vùng đất kỳ ảo Orïsha, bộ phim theo chân một cô gái trẻ trên hành trình khôi phục nguồn phép thuật đã bị cướp đi khỏi dân tộc của mình. Cùng anh trai và hai người con của nhà vua, cô phải đối đầu với một vị vua độc tài để giành lại hy vọng cho cả vương quốc.",
    genres: ["Phiêu lưu", "Gỉa tưởng", "Thần thoại", "Sử thi"],
    duration: 140,
    posterUrl: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRHvU8kfZoZVy94ywoizXAiI2Dhy7_VZPswZBnyST21Tw&s",
    trailerUrl: "https://www.youtube.com/watch?v=NVgj7EU7n2A",
    status: "coming_soon",
  },
  {
    title: "BẮT CÁ BA TAY",
    description: "Phim xoay quanh Yên (Thúy Ngân) là một cô gái trẻ bất ngờ được ba người yêu cũ đồng loạt ngỏ ý nối lại tình xưa ngay sau một lần đi cầu duyên.",
    genres: ["Hài", "Lãng mạn", "Kỳ ảo"],
    duration: 110,
    posterUrl: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTIerv6uljp4g8XLxIgdmTqKBghlFdtyyNMsK0l2NTE6g&s=10",
    trailerUrl: "https://www.youtube.com/watch?v=CxpE_uD2JfE",
    status: "coming_soon",
  },
]);

// Suất chiếu
const showtimes = [];
function addShowtime(movie, room, start) {
  showtimes.push({
    movie: movie._id,
    room: room._id,
    startTime: start,
    endTime: new Date(start.getTime() + movie.duration * 60000),
    normalPrice: 80000,
    vipPrice: 120000,
  });
}

// 4 suất mỗi ngày trong 3 ngày tới
const slots = [
  { movie: 0, room: 0, hour: 10 },
  { movie: 1, room: 1, hour: 14 },
  { movie: 0, room: 1, hour: 18 },
  { movie: 1, room: 0, hour: 19 },
];
for (let day = 1; day <= 3; day++) {
  for (const slot of slots) {
    const start = new Date();
    start.setDate(start.getDate() + day);
    start.setHours(slot.hour, 0, 0, 0);
    addShowtime(movies[slot.movie], rooms[slot.room], start);
  }
}

// Một suất bắt đầu sau 1 giờ nữa, để thử không hủy vé trước giờ chiếu 2 tiếng
addShowtime(movies[0], rooms[0], new Date(Date.now() + 60 * 60 * 1000));

await Showtime.create(showtimes);

console.log(
  "Seed xong. Tài khoản: admin@cinema.com, a@cinema.com, b@cinema.com (mật khẩu 123456)",
);
await mongoose.disconnect();
