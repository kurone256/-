import java.io.IOException;
import java.io.PrintWriter;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

public class GetSubscriptionsServlet extends HttpServlet {

    private Connection dbConnection = null;

    @Override
    public void init() throws ServletException {
        try {
            Class.forName("org.sqlite.JDBC");
            String dbPath = "jdbc:sqlite:" + getServletContext().getRealPath("/WEB-INF") + "/users.db";
            dbConnection = DriverManager.getConnection(dbPath);
        } catch (Exception e) {
            throw new ServletException("DB接続エラー(GetSubscriptions)", e);
        }
    }

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) 
            throws ServletException, IOException {
        
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        PrintWriter out = response.getWriter();
        
        HttpSession session = request.getSession(false); // 既存のセッションを取得
        
        if (session == null || session.getAttribute("loggedInUser") == null) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED); // 401 未認証
            out.print("{\"error\": \"ログインしていません\"}");
            out.flush();
            return;
        }

        String userId = (String) session.getAttribute("loggedInUser");
        
        try {
            String sql = "SELECT subscriptions FROM users WHERE userId = ?";
            PreparedStatement pstmt = dbConnection.prepareStatement(sql);
            pstmt.setString(1, userId);
            ResultSet rs = pstmt.executeQuery();
            
            if (rs.next()) {
                String subscriptions = rs.getString("subscriptions");
                // JSONで返す
                out.print("{\"subscriptions\": \"" + (subscriptions != null ? subscriptions : "") + "\"}");
            } else {
                out.print("{\"subscriptions\": \"\"}"); // ユーザーが見つからない(通常ありえない)
            }
            rs.close();
            pstmt.close();
        } catch (Exception e) {
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            out.print("{\"error\": \"DBエラー\"}");
        }
        out.flush();
    }
    
    @Override
    public void destroy() {
        try { if (dbConnection != null) dbConnection.close(); } catch (Exception e) { e.printStackTrace(); }
    }
}
