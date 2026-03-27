const userModel = require('../schemas/users');
const roleModel = require('../schemas/roles');
const xlsx = require('xlsx');
const crypto = require('crypto');
const mailHandler = require('../utils/senMailHandler');

module.exports = {
    // Hàm import từ Excel mới
    ImportUserExcel: async function (filePath) {
        try {
            const workbook = xlsx.readFile(filePath);
            const sheetName = workbook.SheetNames[0];
            const data = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);

            // Tìm Role USER trong máy bạn (không phân biệt hoa thường)
            let userRole = await roleModel.findOne({ name: { $regex: /USER/i } });

            let summary = { success: 0, fail: 0, details: [] };

            for (let item of data) {
                try {
                    // Tạo pass 16 ký tự ngẫu nhiên
                    const rawPassword = crypto.randomBytes(8).toString('hex');

                    const newUser = new userModel({
                        username: item.username,
                        email: item.email,
                        password: rawPassword,
                        role: userRole ? userRole._id : null,
                        status: true,
                        fullName: item.username
                    });

                    await newUser.save();

                    // Gửi mail mật khẩu
                    await mailHandler.sendRegisMail(item.email, item.username, rawPassword);
                    summary.success++;
                } catch (err) {
                    summary.fail++;
                    summary.details.push({ user: item.username, error: err.message });
                }
            }
            return summary;
        } catch (error) {
            throw error;
        }
    },

    // Các hàm cũ của bạn (giữ nguyên để không lỗi các chức năng khác)
    CreateAnUser: function (username, password, email, role, fullname, avatar, status, logincount) {
        return new userModel({
            username, password, email, fullName: fullname,
            avatarUrl: avatar, status, role, loginCount: logincount
        });
    },
    FindByUsername: async function (username) {
        return await userModel.findOne({ username, isDeleted: false });
    },
    FindByEmail: async function (email) {
        return await userModel.findOne({ email, isDeleted: false });
    },
    GetAllUser: async function () {
        return await userModel.find({ isDeleted: false }).populate({ path: 'role', select: 'name' });
    },
    FindById: async function (id) {
        try {
            return await userModel.findOne({ isDeleted: false, _id: id }).populate({ path: 'role', select: 'name' });
        } catch (e) { return false; }
    }
};