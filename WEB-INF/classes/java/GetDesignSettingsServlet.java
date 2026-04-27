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

public class GetDesignSettingsServlet extends HttpServlet {

    private Connection dbConnection = null;

    @Override
    public void init() throws ServletException {
        try {
            Class.forName("org.sqlite.JDBC");
            String dbPath = "jdbc:sqlite:" + getServletContext().getRealPath("/WEB-INF") + "/users.db";
            dbConnection = DriverManager.getConnection(dbPath);
            System.out.println("GetDesignSettingsServlet: データベースに接続しました。");
        } catch (Exception e) {
            throw new ServletException("DB接続エラー(GetDesignSettings)", e);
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
            out.print("{\"error\": \"ログインしていません\"}");
            out.flush();
            return;
        }

        String userId = (String) session.getAttribute("loggedInUser");
        
        try {
            // ★★★ 修正 (1/3): subscriptions も SELECT する ★★★
            String sql = "SELECT emergencyDesignId, importantDesignId, infoDesignId, todoDesignId, subscriptions, pendingCommand FROM users WHERE userId = ?";
            PreparedStatement pstmt = dbConnection.prepareStatement(sql);
            pstmt.setString(1, userId);
            ResultSet rs = pstmt.executeQuery();
            
            if (rs.next()) {
                String emergency = rs.getString("emergencyDesignId");
                String important = rs.getString("importantDesignId");
                String info = rs.getString("infoDesignId");
                String todo = rs.getString("todoDesignId");
                
                // ★★★ 修正 (2/3): subscriptions と pendingCommand も取得する ★★★
                String subs = rs.getString("subscriptions"); 
                String command = rs.getString("pendingCommand");
                
                // ★★★ 修正 (3/3): JSONに subscriptions と pendingCommand を含めて返す ★★★
                out.print("{" +
                          "\"emergencyDesignId\": \"" + (emergency != null ? emergency : "default") + "\", " +
                          "\"importantDesignId\": \"" + (important != null ? important : "default") + "\", " +
                          "\"infoDesignId\": \"" + (info != null ? info : "default") + "\", " +
                          "\"todoDesignId\": \"" + (todo != null ? todo : "default") + "\", " +
                          "\"subscriptions\": \"" + (subs != null ? subs : "") + "\", " + // ★ subs を追加
                          "\"pendingCommand\": \"" + (command != null ? command : "none") + "\"" +
                          "}");
            } else {
                out.print("{\"error\": \"ユーザーが見つかりません\"}");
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
