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

public class AddSubscriptionServlet extends HttpServlet {

    private Connection dbConnection = null;

    @Override
    public void init() throws ServletException {
        try {
            Class.forName("org.sqlite.JDBC");
            String dbPath = "jdbc:sqlite:" + getServletContext().getRealPath("/WEB-INF") + "/users.db";
            dbConnection = DriverManager.getConnection(dbPath);
        } catch (Exception e) {
            throw new ServletException("DB接続エラー(AddSubscription)", e);
        }
    }

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) 
            throws ServletException, IOException {
        
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        PrintWriter out = response.getWriter();
        
        HttpSession session = request.getSession(false);
        
        if (session == null || session.getAttribute("loggedInUser") == null) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            out.print("{\"success\": false, \"error\": \"ログインしていません\"}");
            out.flush();
            return;
        }

        String userId = (String) session.getAttribute("loggedInUser");
        String newTask = request.getParameter("task");

        if (newTask == null || newTask.isEmpty()) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            out.print("{\"success\": false, \"error\": \"タスクが指定されていません\"}");
            out.flush();
            return;
        }

        try {
            // 1. 現在の登録状況を取得
            String sqlGet = "SELECT subscriptions FROM users WHERE userId = ?";
            PreparedStatement pstmtGet = dbConnection.prepareStatement(sqlGet);
            pstmtGet.setString(1, userId);
            ResultSet rs = pstmtGet.executeQuery();
            
            String currentSubscriptions = "";
            if (rs.next()) {
                currentSubscriptions = rs.getString("subscriptions");
                if (currentSubscriptions == null) currentSubscriptions = "";
            }
            rs.close();
            pstmtGet.close();

            // 2. 新しいタスクを追加 (すでにあれば何もしない)
            if (!currentSubscriptions.contains(newTask)) {
                String newSubscriptions = currentSubscriptions.isEmpty() ? newTask : currentSubscriptions + "," + newTask;
                
                // 3. データベースを更新
                String sqlUpdate = "UPDATE users SET subscriptions = ? WHERE userId = ?";
                PreparedStatement pstmtUpdate = dbConnection.prepareStatement(sqlUpdate);
                pstmtUpdate.setString(1, newSubscriptions);
                pstmtUpdate.setString(2, userId);
                pstmtUpdate.executeUpdate();
                pstmtUpdate.close();
                
                out.print("{\"success\": true}");
            } else {
                 out.print("{\"success\": false, \"error\": \"既に登録済みです\"}");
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
