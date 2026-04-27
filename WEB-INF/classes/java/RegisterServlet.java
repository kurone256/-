import java.io.IOException;
import java.io.PrintWriter;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.security.MessageDigest;
import java.nio.charset.StandardCharsets;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.ServletContext;

public class RegisterServlet extends HttpServlet {

    private Connection dbConnection = null;
    private String dbPath;

    // 1. Servlet初期化時にデータベースへ接続
    @Override
    public void init() throws ServletException {
        try {
            Class.forName("org.sqlite.JDBC");
            ServletContext context = getServletContext();
            String webInfPath = context.getRealPath("/WEB-INF");
            dbPath = "jdbc:sqlite:" + webInfPath + "/users.db";
            
            System.out.println("RegisterServlet: データベースパス: " + dbPath);
            dbConnection = DriverManager.getConnection(dbPath);
            
            // ★★★ 修正されたテーブル作成SQL ★★★
            Statement stmt = dbConnection.createStatement();
            String sql = "CREATE TABLE IF NOT EXISTS users (" +
                         " id INTEGER PRIMARY KEY AUTOINCREMENT," +
                         " userId TEXT NOT NULL UNIQUE," +
                         " passwordHash TEXT NOT NULL," +
                         " subscriptions TEXT)"; // 'subscriptions'列を追加
            stmt.executeUpdate(sql);
            stmt.close();
            
            System.out.println("RegisterServlet: SQLiteデータベースに接続し、テーブルを準備しました。");

        } catch (Exception e) {
            throw new ServletException("データベース接続エラー", e);
        }
    }

    // 2. 新規登録フォームからPOSTリクエストが来たとき
    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) 
            throws ServletException, IOException {
        
        String userId = request.getParameter("userId");
        String password = request.getParameter("password");

        response.setContentType("text/html; charset=UTF-8");
        PrintWriter out = response.getWriter();

        if (userId == null || userId.isEmpty() || password == null || password.isEmpty()) {
            out.println("<html><body><h2>エラー: ユーザーIDまたはパスワードが空です。</h2><a href='account.html'>戻る</a></body></html>");
            return;
        }

        try {
            String passwordHash = hashPassword(password);

            // ユーザーが既に存在するかチェック
            String checkSql = "SELECT COUNT(*) FROM users WHERE userId = ?";
            PreparedStatement pstmtCheck = dbConnection.prepareStatement(checkSql);
            pstmtCheck.setString(1, userId);
            ResultSet rs = pstmtCheck.executeQuery();
            
            if (rs.next() && rs.getInt(1) > 0) {
                // ユーザーが既に存在する場合
                out.println("<html><body><h2>エラー: そのユーザーIDは既に使用されています。</h2><a href='account.html'>戻る</a></body></html>");
            } else {
                // ★★★ 修正されたINSERT文 ★★★
                // ユーザーが存在しない場合、データベースに挿入
                String insertSql = "INSERT INTO users (userId, passwordHash, subscriptions) VALUES (?, ?, ?)";
                PreparedStatement pstmtInsert = dbConnection.prepareStatement(insertSql);
                pstmtInsert.setString(1, userId);
                pstmtInsert.setString(2, passwordHash);
                pstmtInsert.setString(3, ""); // ★ subscriptions列に空文字列をセット
                pstmtInsert.executeUpdate();
                
                out.println("<html><body><h2>登録完了: ユーザー '" + userId + "' を登録しました。</h2><a href='account.html'>ログインページに戻る</a></body></html>");
                pstmtInsert.close();
            }
            rs.close();
            pstmtCheck.close();

        } catch (SQLException e) {
            // ★ エラーログに詳細を追加
            System.err.println("SQLエラー: " + e.getMessage());
            throw new ServletException("データベース処理エラー", e);
        } catch (Exception e) {
            throw new ServletException("パスワードハッシュ化エラー", e);
        }
    }

    // 3. Servlet終了時
    @Override
    public void destroy() {
        try {
            if (dbConnection != null && !dbConnection.isClosed()) {
                dbConnection.close();
                System.out.println("RegisterServlet: SQLiteデータベース接続を閉じました。");
            }
        } catch (SQLException e) { e.printStackTrace(); }
    }

    // 4. パスワードハッシュ化関数 (変更なし)
    private String hashPassword(String password) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        byte[] hash = digest.digest(password.getBytes(StandardCharsets.UTF_8));
        StringBuilder hexString = new StringBuilder();
        for (byte b : hash) {
            String hex = Integer.toHexString(0xff & b);
            if(hex.length() == 1) hexString.append('0');
            hexString.append(hex);
        }
        return hexString.toString();
    }
}
