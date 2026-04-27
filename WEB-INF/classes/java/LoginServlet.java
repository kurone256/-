import java.io.IOException;
import java.io.PrintWriter;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.security.MessageDigest; // パスワードハッシュ化のため
import java.nio.charset.StandardCharsets; // 文字コード指定のため

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.ServletContext;
import jakarta.servlet.http.HttpSession; // ★ ログイン状態を保存するために追加

public class LoginServlet extends HttpServlet {

    private Connection dbConnection = null;
    private String dbPath;

    // 1. Servlet初期化時にデータベースへ接続（RegisterServletと同じ）
    @Override
    public void init() throws ServletException {
        try {
            Class.forName("org.sqlite.JDBC");
            ServletContext context = getServletContext();
            String webInfPath = context.getRealPath("/WEB-INF");
            dbPath = "jdbc:sqlite:" + webInfPath + "/users.db";
            
            System.out.println("LoginServlet: データベースパス: " + dbPath);
            dbConnection = DriverManager.getConnection(dbPath);
            System.out.println("LoginServlet: SQLiteデータベースに接続しました。");

        } catch (Exception e) {
            throw new ServletException("データベース接続エラー (LoginServlet)", e);
        }
    }

    // 2. ログインフォームからPOSTリクエストが来たときに呼ばれる
    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) 
            throws ServletException, IOException {
        
        // フォームから送られてきたパラメータを取得
        String userId = request.getParameter("userId");
        String password = request.getParameter("password");

        response.setContentType("text/html; charset=UTF-8");
        PrintWriter out = response.getWriter();

        if (userId == null || userId.isEmpty() || password == null || password.isEmpty()) {
            response.sendRedirect("account.html"); // 入力が空なら戻す
            return;
        }

        try {
            // ★ 入力されたパスワードを、登録時と同じ方法でハッシュ化
            String passwordHash = hashPassword(password);

            // データベースでユーザーIDとハッシュ化されたパスワードが一致するか検索
            String sql = "SELECT * FROM users WHERE userId = ? AND passwordHash = ?";
            PreparedStatement pstmt = dbConnection.prepareStatement(sql);
            pstmt.setString(1, userId);
            pstmt.setString(2, passwordHash);
            ResultSet rs = pstmt.executeQuery();

            if (rs.next()) {
                // ★★★ ログイン成功 ★★★
                System.out.println("ログイン成功: " + userId);
                
                // ログイン状態を「セッション」に保存
                HttpSession session = request.getSession();
                session.setAttribute("loggedInUser", userId);
                
                // メインメニューページにリダイレクト（画面遷移）
                response.sendRedirect("main_menu.html");

            } else {
                // ★★★ ログイン失敗 (IDまたはパスワードが違う) ★★★
                System.out.println("ログイン失敗: " + userId);
                out.println("<html><head><title>エラー</title><meta charset='UTF-8'></head><body>");
                out.println("<h2>エラー: ユーザーIDまたはパスワードが間違っています。</h2>");
                out.println("<a href='account.html'>ログインページに戻る</a>");
                out.println("</body></html>");
            }
            rs.close();
            pstmt.close();

        } catch (SQLException e) {
            throw new ServletException("データベース処理エラー (LoginServlet)", e);
        } catch (Exception e) {
            throw new ServletException("パスワードハッシュ化エラー (LoginServlet)", e);
        }
    }

    // 3. Servlet終了時にデータベース接続を閉じる
    @Override
    public void destroy() {
        try {
            if (dbConnection != null && !dbConnection.isClosed()) {
                dbConnection.close();
                System.out.println("LoginServlet: SQLiteデータベース接続を閉じました。");
            }
        } catch (SQLException e) {
            e.printStackTrace();
        }
    }

    // ★ パスワードをハッシュ化するヘルパー関数 (RegisterServletと全く同じもの)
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
