import java.io.IOException;
import java.io.PrintWriter;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.util.Arrays;
import java.util.List; // ★ (Listは元からありましたね)

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

public class SetDesignSettingsServlet extends HttpServlet {

    private Connection dbConnection = null;
    
    // ★★★ 修正箇所 (1/2): 許可リストに "todoDesignId" を追加 ★★★
    private final List<String> validCategories = Arrays.asList("emergency", "important", "info", "todoDesignId");

    // Servlet初期化時にデータベースに接続
    @Override
    public void init() throws ServletException {
        try {
            Class.forName("org.sqlite.JDBC");
            String dbPath = "jdbc:sqlite:" + getServletContext().getRealPath("/WEB-INF") + "/users.db";
            dbConnection = DriverManager.getConnection(dbPath);
            System.out.println("SetDesignSettingsServlet: データベースに接続しました。");
        } catch (Exception e) {
            throw new ServletException("DB接続エラー(SetDesign)", e);
        }
    }

    // GETリクエスト（JavaScriptのfetch）に応答
    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) 
            throws ServletException, IOException {
        
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        PrintWriter out = response.getWriter();
        
        HttpSession session = request.getSession(false);
        
        // ★ セキュリティ：ログインしているか確認
        if (session == null || session.getAttribute("loggedInUser") == null) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            out.print("{\"success\": false, \"error\": \"ログインしていません\"}");
            out.flush();
            return;
        }

        String userId = (String) session.getAttribute("loggedInUser");
        String category = request.getParameter("category");
        String designId = request.getParameter("designId");

        // ★ パラメータが正しいか検証 (修正された validCategories が使われる)
        if (category == null || !validCategories.contains(category) || designId == null) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            out.print("{\"success\": false, \"error\": \"パラメータが無効です\"}");
            out.flush();
            return;
        }

        try {
            // ★ カテゴリ名に応じて、更新するDBの列名を動的に決定
            String columnName = "";
            if (category.equals("emergency")) {
                columnName = "emergencyDesignId";
            } else if (category.equals("important")) {
                columnName = "importantDesignId";
            } else if (category.equals("info")) {
                columnName = "infoDesignId";
            } 
            // ★★★ 修正箇所 (2/2): "todoDesignId" のマッピングを追加 ★★★
            else if (category.equals("todoDesignId")) {
                columnName = "todoDesignId";
            }

            // ★ データベースの該当する列を更新
            // (columnName が動的に設定されるため、SQL文は変更不要)
            String sqlUpdate = "UPDATE users SET " + columnName + " = ? WHERE userId = ?";
            
            PreparedStatement pstmtUpdate = dbConnection.prepareStatement(sqlUpdate);
            pstmtUpdate.setString(1, designId);
            pstmtUpdate.setString(2, userId);
            int rowsAffected = pstmtUpdate.executeUpdate();
            pstmtUpdate.close();
            
            if (rowsAffected > 0) {
                out.print("{\"success\": true}");
                System.out.println("ユーザー " + userId + " の " + columnName + " を " + designId + " に更新しました。");
            } else {
                out.print("{\"success\": false, \"error\": \"ユーザーが見つかりません\"}");
            }
        } catch (Exception e) {
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            out.print("{\"success\": false, \"error\": \"DBエラー\"}");
        }
        out.flush();
    }
    
    @Override
    public void destroy() {
        try { if (dbConnection != null) dbConnection.close(); } catch (Exception e) { e.printStackTrace(); }
    }
}
