const mongoose = require("mongoose");
const XLSX = require("xlsx");
const crypto = require("crypto");
const path = require("path");
const User = require("../schemas/users");
const Role = require("../schemas/roles");
const { sendRegisMail } = require("./senMailHandler");

/**
 * Hàm nhập người dùng từ file Excel
 * @param {string} filePath Đường dẫn tới file Excel
 */
const importUsersFromExcel = async (filePath) => {
    try {
        // 1. Kết nối tới MongoDB (sử dụng URI từ app.js)
        const uri = "mongodb+srv://tuantuntun03:Tuan123456@cluster0.qvabg.mongodb.net/tuanahn?retryWrites=true&w=majority";
        if (mongoose.connection.readyState === 0) {
            await mongoose.connect(uri);
        }
        console.log("Đã kết nối tới MongoDB");

        // 2. Tìm role "user"
        let userRole = await Role.findOne({ name: { $regex: /^user$/i } });
        if (!userRole) {
            console.log("Không tìm thấy role 'user'. Đang khởi tạo...");
            userRole = await new Role({ name: "user", description: "Default customer role" }).save();
            console.log(`Đã tạo role mới: ${userRole.name} (id: ${userRole._id})`);
        }

        // 3. Đọc file Excel
        const workbook = XLSX.readFile(filePath);
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const usersData = XLSX.utils.sheet_to_json(sheet);

        console.log(`Tìm thấy ${usersData.length} dòng dữ liệu.`);

        // 4. Xử lý từng người dùng
        for (const data of usersData) {
            // Lấy username và email (hỗ trợ cả chữ hoa/thường trong header Excel)
            const username = data.username || data.Username;
            const email = data.email || data.Email;

            if (!username || !email) {
                console.log("Bỏ qua dòng dữ liệu không hợp lệ:", data);
                continue;
            }

            // Kiểm tra người dùng đã tồn tại chưa
            const existingUser = await User.findOne({ $or: [{ email }, { username }] });
            if (existingUser) {
                console.log(`Người dùng ${username} (${email}) đã tồn tại, bỏ qua.`);
                continue;
            }

            // Tạo mật khẩu ngẫu nhiên 16 ký tự (8 byte hex = 16 ký tự)
            const randomPassword = crypto.randomBytes(8).toString("hex");

            // Tạo người dùng mới
            // Mật khẩu sẽ tự động được băm nhờ hook pre('save') trong schema
            const newUser = new User({
                username: username.toString().trim(),
                email: email.toString().trim().toLowerCase(),
                password: randomPassword,
                role: userRole._id,
                status: true // Mặc định kích hoạt
            });

            await newUser.save();
            console.log(`- Đã tạo user: ${username}`);

            // 5. Gửi email qua Mailtrap
            try {
                await sendRegisMail(email, randomPassword);
                console.log(`  => Đã gửi email mật khẩu tới ${email}`);
            } catch (mailError) {
                console.error(`  => Lỗi gửi email tới ${email}:`, mailError.message);
            }
        }

        console.log("Quá trình import hoàn tất!");
    } catch (error) {
        console.error("Lỗi khi import người dùng:", error);
    } finally {
        // Ngắt kết nối nếu đây là script chạy độc lập
        if (require.main === module) {
            await mongoose.disconnect();
            console.log("Đã ngắt kết nối MongoDB");
        }
    }
};

// Cho phép chạy trực tiếp từ command line: node utils/importUsers.js
if (require.main === module) {
    const excelPath = path.join(__dirname, "../user.xlsx");
    importUsersFromExcel(excelPath);
}

module.exports = importUsersFromExcel;
